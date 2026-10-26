'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, ExternalLink, Edit, Package, Filter } from 'lucide-react';
import Price from '@/components/ui/Price';
import Badge from '@/components/ui/Badge';
import { getOptimizedCloudinaryUrl } from '@/lib/cloudinary-url';

export default function ProductListTable({ products = [] }) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [stockFilter, setStockFilter] = useState('ALL');

  const categories = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.slug.toLowerCase().includes(search.toLowerCase()) ||
        (p.collection && p.collection.toLowerCase().includes(search.toLowerCase()));

      const matchesCategory = categoryFilter === 'ALL' || p.category === categoryFilter;

      let matchesStock = true;
      if (stockFilter === 'OUT') matchesStock = p.totalStock === 0;
      else if (stockFilter === 'LOW') matchesStock = p.totalStock > 0 && p.totalStock <= 5;
      else if (stockFilter === 'IN') matchesStock = p.totalStock > 5;

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, search, categoryFilter, stockFilter]);

  return (
    <div className="space-y-4">
      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by name or collection..."
            className="focus-ring w-full rounded-xl border border-white/10 bg-black/40 pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 text-xs text-zinc-400">
            <Filter className="h-3.5 w-3.5 text-zinc-500" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-transparent text-white focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-zinc-900">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c} className="bg-zinc-900">{c}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 text-xs text-zinc-400">
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="bg-transparent text-white focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-zinc-900">All Stock</option>
              <option value="IN" className="bg-zinc-900">In Stock (&gt;5)</option>
              <option value="LOW" className="bg-zinc-900">Low Stock (1-5)</option>
              <option value="OUT" className="bg-zinc-900">Sold Out (0)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/40 backdrop-blur-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/8 bg-white/2 text-micro uppercase tracking-widest text-zinc-400">
                <th className="px-5 py-3.5 font-semibold">Product</th>
                <th className="px-5 py-3.5 font-semibold">Category</th>
                <th className="px-5 py-3.5 font-semibold">Inventory</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 text-right font-semibold">Price</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-zinc-500">
                    <Package className="mx-auto h-8 w-8 text-zinc-600 mb-2" />
                    No products match your search or filter.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isCloudinary = p.image_url?.includes('res.cloudinary.com');
                  return (
                    <tr
                      key={p.id}
                      className="transition hover:bg-white/3 motion-reduce:transition-none"
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/admin/products/${p.id}`}
                          className="focus-ring flex items-center gap-3.5 rounded group"
                        >
                          <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-zinc-950">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={getOptimizedCloudinaryUrl(p.image_url, 'thumb')}
                              alt=""
                              className="h-full w-full object-cover transition-transform group-hover:scale-105"
                            />
                            {isCloudinary && (
                              <span
                                className="absolute bottom-0 right-0 h-2 w-2 rounded-tl bg-red-500"
                                title="Cloudinary CDN"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="block font-semibold text-white group-hover:text-red-400 transition truncate">
                              {p.name}
                            </span>
                            <span className="text-[11px] font-mono text-zinc-500">
                              /{p.slug}
                            </span>
                          </div>
                        </Link>
                      </td>

                      <td className="px-5 py-3.5">
                        <span className="rounded-md border border-white/5 bg-white/3 px-2 py-1 text-micro font-medium text-zinc-300">
                          {p.category}
                        </span>
                        {p.collection && (
                          <span className="ml-1.5 text-micro text-zinc-500">
                            {p.collection}
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        <span
                          className={`font-semibold ${
                            p.totalStock === 0
                              ? 'text-red-400'
                              : p.totalStock <= 5
                              ? 'text-amber-400'
                              : 'text-zinc-200'
                          }`}
                        >
                          {p.totalStock} units
                        </span>
                        <span className="block text-micro text-zinc-500">
                          {p.variants?.length ?? 0} size variants
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        <Badge variant={p.active ? 'accent' : 'neutral'}>
                          {p.active ? 'Live' : 'Hidden'}
                        </Badge>
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <Price paise={Number(p.price_paise)} className="font-bold text-white" />
                        {p.compare_at_paise && (
                          <span className="block text-micro text-zinc-500 line-through">
                            ₹{Number(p.compare_at_paise) / 100}
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/product/${p.slug}`}
                            target="_blank"
                            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white transition"
                            title="View on Storefront"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <Link
                            href={`/admin/products/${p.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-micro font-medium text-zinc-300 hover:border-white/20 hover:text-white transition"
                          >
                            <Edit className="h-3 w-3" />
                            Edit
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
