-- Refunds.
--
-- The order_status enum has carried 'REFUNDED' since 0001 and the webhook
-- parser has recognised pg.refund.* events, but nothing could ever initiate a
-- refund: the admin panel had no action and there was nowhere to record one.
-- This adds the missing half.
--
-- Why a table rather than a column on orders:
--
--   1. A refund is asynchronous. PhonePe accepts the request, returns PENDING,
--      and the outcome arrives later by webhook. Something has to hold the
--      in-flight state, and "the order is sort of refunded" is not a state.
--   2. Refunds can be partial and repeated -- two ₹500 refunds against a ₹1899
--      order. A single column cannot express that; a sum over rows can.
--   3. A failed refund must stay on the record. Overwriting a column loses the
--      fact that money was attempted and did not move.

create type refund_state as enum ('PENDING', 'COMPLETED', 'FAILED');

create table refunds (
  id                  uuid primary key default gen_random_uuid(),
  order_id            uuid not null references orders (id) on delete cascade,

  -- Ours, sent to PhonePe as merchantRefundId. Same character class as
  -- merchant_order_id because it travels the same API. This is the idempotency
  -- key: retrying with the same id does not refund twice, which is what makes
  -- a retry after a network timeout safe.
  merchant_refund_id  text not null unique
                      check (merchant_refund_id ~ '^[A-Za-z0-9_-]{1,63}$'),

  -- PhonePe's own id for the refund, returned by the create call. Null until
  -- they answer, and null forever if the request never reached them.
  provider_refund_id  text,

  state               refund_state not null default 'PENDING',
  amount_paise        bigint not null check (amount_paise > 0),

  -- Who asked for it, and why. A refund is a privileged movement of money, so
  -- the actor is recorded on the row itself rather than only in the audit log:
  -- the audit log is best-effort by design (see lib/admin.js), and this is not.
  actor_id            uuid references auth.users (id) on delete set null,
  actor_email         text,
  reason              text not null default '',

  -- Whole gateway payload of the most recent update, for dispute resolution.
  raw_payload         jsonb,

  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index refunds_order_idx on refunds (order_id);
create index refunds_state_idx on refunds (state);

create trigger refunds_touch_updated_at
  before update on refunds
  for each row execute function touch_updated_at();

-- ─── the amount guard ────────────────────────────────────────────────────────
--
-- Refunding more than was charged is the failure that matters here, and it is
-- not something to leave to application code: two admins clicking "refund
-- ₹1000" on a ₹1500 order at the same moment both read "₹0 refunded so far"
-- and both pass a check written in JavaScript.
--
-- This function is the serialisation point. It locks the order row, sums the
-- refunds that already exist, and inserts only if the new total still fits.
-- The second caller waits for the first to commit, then sees the real total.

create or replace function request_refund(
  p_merchant_order_id text,
  p_merchant_refund_id text,
  p_amount_paise bigint,
  p_actor_id uuid,
  p_actor_email text,
  p_reason text
)
returns refunds
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order   orders%rowtype;
  v_already bigint;
  v_row     refunds%rowtype;
begin
  if p_amount_paise is null or p_amount_paise <= 0 then
    raise exception 'refund amount must be positive';
  end if;

  -- FOR UPDATE: the lock that makes the sum below trustworthy.
  select * into v_order
    from orders
   where merchant_order_id = p_merchant_order_id
   for update;

  if not found then
    raise exception 'order % not found', p_merchant_order_id;
  end if;

  -- Only money that actually arrived can go back. A CREATED or FAILED order was
  -- never charged; cancelling is the correct action there, not refunding.
  if v_order.status not in ('PAID', 'FULFILLED', 'REFUNDED') then
    raise exception 'cannot refund an order in state %', v_order.status;
  end if;

  -- PENDING counts against the cap. A refund in flight is money already
  -- promised, and excluding it would let two concurrent requests each fit
  -- under the cap while together exceeding it.
  select coalesce(sum(amount_paise), 0) into v_already
    from refunds
   where order_id = v_order.id
     and state in ('PENDING', 'COMPLETED');

  if v_already + p_amount_paise > v_order.total_paise then
    raise exception 'refund of % exceeds the % remaining on this order',
      p_amount_paise, v_order.total_paise - v_already;
  end if;

  insert into refunds (
    order_id, merchant_refund_id, amount_paise, actor_id, actor_email, reason
  )
  values (
    v_order.id, p_merchant_refund_id, p_amount_paise, p_actor_id, p_actor_email,
    coalesce(p_reason, '')
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function request_refund(text, text, bigint, uuid, text, text) from public;
grant execute on function request_refund(text, text, bigint, uuid, text, text) to service_role;

-- ─── settling a refund ───────────────────────────────────────────────────────
--
-- Called when PhonePe tells us the outcome, by webhook or by polling. Moves the
-- refund row and, if the order is now fully refunded, the order itself.
--
-- Idempotent: the guard on the current state means a redelivered webhook
-- updates zero rows and returns false rather than double-counting.

create or replace function settle_refund(
  p_merchant_refund_id text,
  p_state refund_state,
  p_provider_refund_id text default null,
  p_raw jsonb default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_refund  refunds%rowtype;
  v_order   orders%rowtype;
  v_settled bigint;
begin
  update refunds
     set state              = p_state,
         provider_refund_id = coalesce(p_provider_refund_id, provider_refund_id),
         raw_payload        = coalesce(p_raw, raw_payload)
   where merchant_refund_id = p_merchant_refund_id
     -- Only a PENDING refund may move. A COMPLETED one is final, and a
     -- redelivered webhook must not reopen it.
     and state = 'PENDING'
  returning * into v_refund;

  if not found then
    return false;
  end if;

  if p_state <> 'COMPLETED' then
    return true;
  end if;

  select * into v_order from orders where id = v_refund.order_id for update;

  select coalesce(sum(amount_paise), 0) into v_settled
    from refunds
   where order_id = v_order.id
     and state = 'COMPLETED';

  -- Only a fully refunded order becomes REFUNDED. A partial refund leaves the
  -- order PAID or FULFILLED, which is the truth: the customer still has goods
  -- and we still have some of their money.
  if v_settled >= v_order.total_paise and v_order.status <> 'REFUNDED' then
    update orders set status = 'REFUNDED' where id = v_order.id;
  end if;

  return true;
end;
$$;

revoke all on function settle_refund(text, refund_state, text, jsonb) from public;
grant execute on function settle_refund(text, refund_state, text, jsonb) to service_role;

-- ─── access ──────────────────────────────────────────────────────────────────
-- RLS on, no policy for anon or authenticated: refunds are admin-only data and
-- reach the admin panel through the service-role client. An absent policy is a
-- deliberate deny, matching the treatment of `payments` in 0002.

alter table refunds enable row level security;

grant select, insert, update on refunds to service_role;
