import {useEffect, useMemo, useRef, useState} from 'react';
import {useNavigate, useSearchParams} from 'react-router-dom';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {type ColumnDef} from '@tanstack/react-table';
import {z} from 'zod';
import {DashboardCard} from '../components/DashboardCard';
import {DataTable} from '../components/DataTable';
import {FormField, INPUT_CLASS} from '../components/FormField';
import {
  AlertTriangle,
  Calculator,
  Download,
  Eye,
  Package,
  PackagePlus,
  Plus,
  Search,
  Trash2,
  Upload,
  Wallet,
  X,
} from '../components/Icons';
import {Modal} from '../components/Modal';
import {ProductThumbnail} from '../components/ProductThumbnail';
import {StatusBadge} from '../components/StatusBadge';
import {useWorkspace} from '../hooks/useWorkspace';
import type {Product} from '../types/business';
import {downloadCSV, formatBDT, TODAY_ISO} from '../utils/formatters';
import {productSchema} from '../utils/validation';

type ProductFormValues = z.infer<typeof productSchema>;
type StockFilter = 'All' | 'Healthy' | 'Low Stock' | 'Out of Stock';

const STOCK_FILTERS: StockFilter[] = ['All', 'Out of Stock', 'Low Stock', 'Healthy'];
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

function getStockStatus(p: Product): Exclude<StockFilter, 'All'> {
  if (p.qty === 0) return 'Out of Stock';
  if (p.qty <= p.min) return 'Low Stock';
  return 'Healthy';
}

function getSuggestedReorderQty(p: Product): number {
  if (p.qty > p.min) return 0;
  return Math.max(10, p.min * 2 - p.qty);
}

function readImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      reject(new Error('Upload a JPG, PNG, or WebP image file.'));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      reject(new Error('Image must be 2 MB or smaller.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read the selected image.'));
    };
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}

export function InventoryPage() {
  const navigate = useNavigate();
  const {activeBusiness, addProduct, updateProductImage, restockProduct, deleteProduct, addToast} =
    useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [detailSku, setDetailSku] = useState<string | null>(null);

  const [uploadPreview, setUploadPreview] = useState<string | undefined>(undefined);
  const [uploadError, setUploadError] = useState('');
  const [detailUploadError, setDetailUploadError] = useState('');

  const addFileInputRef = useRef<HTMLInputElement>(null);
  const detailFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setShowAddModal(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, {replace: true});
    }
  }, [searchParams, setSearchParams]);

  const {
    register,
    handleSubmit,
    reset,
    formState: {errors, isSubmitting},
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema) as never,
    defaultValues: {
      name: '',
      category: 'Electronics',
      supplier: '',
      qty: 10,
      min: 5,
      cost: 0,
    },
  });

  const detailProduct = useMemo(
    () => activeBusiness.products.find((p) => p.sku === detailSku) ?? null,
    [activeBusiness.products, detailSku],
  );

  const stats = useMemo(() => {
    let totalUnits = 0;
    let totalValue = 0;
    let lowCount = 0;
    let outCount = 0;
    for (const p of activeBusiness.products) {
      totalUnits += p.qty;
      totalValue += p.qty * p.cost;
      if (p.qty === 0) outCount += 1;
      else if (p.qty <= p.min) lowCount += 1;
    }
    return {totalUnits, totalValue, lowCount, outCount};
  }, [activeBusiness.products]);

  const reorderSuggestions = useMemo(
    () => activeBusiness.products.filter((p) => p.qty <= p.min),
    [activeBusiness.products],
  );

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeBusiness.products.filter((p) => {
      const status = getStockStatus(p);
      if (stockFilter !== 'All' && status !== stockFilter) return false;
      if (!q) return true;
      return (
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.supplier ?? '').toLowerCase().includes(q)
      );
    });
  }, [activeBusiness.products, query, stockFilter]);

  const handleAddImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const dataUrl = await readImageFile(file);
      setUploadPreview(dataUrl);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Invalid image file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleDetailImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !detailProduct) return;
    setDetailUploadError('');
    try {
      const dataUrl = await readImageFile(file);
      updateProductImage(detailProduct.sku, dataUrl);
    } catch (err: unknown) {
      setDetailUploadError(err instanceof Error ? err.message : 'Invalid image file.');
    } finally {
      e.target.value = '';
    }
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    setUploadPreview(undefined);
    setUploadError('');
  };

  const handleAddProduct = (values: ProductFormValues) => {
    addProduct({
      name: values.name,
      category: values.category,
      supplier: values.supplier || undefined,
      qty: values.qty,
      min: values.min,
      cost: values.cost,
      imageUrl: uploadPreview,
    });
    reset({
      name: '',
      category: 'Electronics',
      supplier: '',
      qty: 10,
      min: 5,
      cost: 0,
    });
    closeAddModal();
  };

  const handleExportCSV = () => {
    downloadCSV(
      `${activeBusiness.id}-inventory-${TODAY_ISO}.csv`,
      filteredProducts.map((p) => ({
        SKU: p.sku,
        ProductName: p.name,
        Category: p.category,
        Supplier: p.supplier ?? '',
        StockQty: p.qty,
        MinLevel: p.min,
        UnitCostBDT: p.cost,
        StockValueBDT: p.qty * p.cost,
        Status: getStockStatus(p),
      })),
    );
    addToast(`Exported ${filteredProducts.length} products to CSV.`, 'info');
  };

  const columns = useMemo<ColumnDef<Product, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Product',
        cell: ({row}) => (
          <div className="flex items-center gap-3 min-w-[210px]">
            <ProductThumbnail
              src={row.original.imageUrl}
              alt={row.original.name}
              size="md"
            />
            <div className="flex flex-col min-w-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setDetailUploadError('');
                  setDetailSku(row.original.sku);
                }}
                className="font-semibold text-primary-text hover:text-brand-blue-dark text-left truncate transition-colors"
              >
                {row.original.name}
              </button>
              <span className="text-[11px] text-muted-text truncate">
                <span className="font-mono">{row.original.sku}</span> ·{' '}
                {row.original.supplier || 'Direct distributor'}
              </span>
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'category',
        header: 'Category',
        cell: ({row}) => <span className="text-secondary-text">{row.original.category}</span>,
      },
      {
        accessorKey: 'qty',
        header: 'Stock',
        meta: {align: 'right'},
        cell: ({row}) => (
          <span className="font-semibold text-primary-text tabular-nums whitespace-nowrap">
            {row.original.qty}{' '}
            <span className="text-[11px] font-normal text-muted-text">
              / min {row.original.min}
            </span>
          </span>
        ),
      },
      {
        accessorKey: 'cost',
        header: 'Unit Cost',
        meta: {align: 'right'},
        cell: ({row}) => (
          <span className="text-primary-text tabular-nums">
            {formatBDT(row.original.cost, activeBusiness.currencySymbol)}
          </span>
        ),
      },
      {
        id: 'value',
        header: 'Stock Value',
        accessorFn: (p) => p.qty * p.cost,
        meta: {align: 'right'},
        cell: ({row}) => (
          <span className="font-semibold text-primary-text tabular-nums">
            {formatBDT(row.original.qty * row.original.cost, activeBusiness.currencySymbol)}
          </span>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (p) => getStockStatus(p),
        cell: ({row}) => {
          const status = getStockStatus(row.original);
          const tone =
            status === 'Healthy' ? 'success' : status === 'Low Stock' ? 'warning' : 'danger';
          return <StatusBadge label={status} tone={tone} />;
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        meta: {align: 'right'},
        cell: ({row}) => (
          <div
            className="inline-flex items-center justify-end gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label={`View details for ${row.original.name}`}
              title="View details & photo"
              onClick={() => {
                setDetailUploadError('');
                setDetailSku(row.original.sku);
              }}
              className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-default-border text-secondary-text hover:bg-secondary-bg hover:text-primary-text transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => restockProduct(row.original.sku, 10)}
              className="h-7 px-2.5 rounded-md bg-light-blue-surface text-light-on-primary-container hover:bg-brand-blue hover:text-white text-[12px] font-medium transition-colors whitespace-nowrap"
            >
              +10 Restock
            </button>
            <button
              type="button"
              aria-label={`Delete ${row.original.sku}`}
              onClick={() => {
                if (detailSku === row.original.sku) setDetailSku(null);
                deleteProduct(row.original.sku);
              }}
              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-muted-text hover:text-danger hover:bg-danger-surface/60 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ),
      },
    ],
    [activeBusiness.currencySymbol, deleteProduct, detailSku, restockProduct],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[34px] font-bold tracking-tight text-primary-text">
            Inventory Management
          </h1>
          <p className="text-[14px] text-secondary-text mt-1">
            Monitor warehouse quantities, automatic reorder alerts, and stock value for {activeBusiness.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filteredProducts.length === 0}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-default-border bg-card-bg hover:bg-secondary-bg text-[13px] font-medium text-primary-text transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-secondary-text" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-[13px] font-semibold transition-colors shadow-[0_1px_2px_rgba(14,165,233,0.3)]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <DashboardCard
          title="Tracked SKUs"
          value={activeBusiness.products.length}
          subtitle={`${stats.totalUnits} total units on hand`}
          icon={<Package className="w-5 h-5" />}
        />
        <DashboardCard
          title="Inventory Value"
          value={formatBDT(stats.totalValue, activeBusiness.currencySymbol)}
          subtitle="At current unit cost"
          badgeText="Active"
          badgeTone="info"
          icon={<Wallet className="w-5 h-5" />}
        />
        <DashboardCard
          title="Low Stock Alerts"
          value={stats.lowCount}
          subtitle="At or below reorder level"
          badgeText={stats.lowCount > 0 ? 'Reorder' : 'Healthy'}
          badgeTone={stats.lowCount > 0 ? 'warning' : 'success'}
          icon={<AlertTriangle className="w-5 h-5" />}
        />
        <DashboardCard
          title="Out of Stock"
          value={stats.outCount}
          subtitle="Immediate restock required"
          badgeText={stats.outCount > 0 ? 'Urgent' : 'Clear'}
          badgeTone={stats.outCount > 0 ? 'danger' : 'success'}
          icon={<PackagePlus className="w-5 h-5" />}
        />
      </section>

      {/* Reorder Suggestions Panel */}
      {reorderSuggestions.length > 0 && (
        <section className="bg-warning-surface/55 border border-warning/25 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-on-warning-surface shrink-0" />
              <h2 className="text-[15px] font-semibold text-primary-text">
                Automatic Reorder Warnings ({reorderSuggestions.length})
              </h2>
            </div>
            <span className="text-[12px] text-secondary-text">
              Items at or below minimum stock threshold
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {reorderSuggestions.map((item) => {
              const suggestedQty = getSuggestedReorderQty(item);
              return (
                <div
                  key={item.sku}
                  className="bg-card-bg border border-default-border rounded-lg p-3.5 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setDetailUploadError('');
                      setDetailSku(item.sku);
                    }}
                    className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-85 transition-opacity"
                  >
                    <ProductThumbnail src={item.imageUrl} alt={item.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-primary-text truncate">
                        {item.name}
                      </p>
                      <p className="text-[12px] text-secondary-text tabular-nums">
                        {item.qty} on hand · min {item.min}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => restockProduct(item.sku, suggestedQty)}
                    className="shrink-0 h-8 px-3 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-[12px] font-semibold transition-colors whitespace-nowrap"
                  >
                    +{suggestedQty} Restock
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Product Table */}
      <section className="bg-card-bg border border-default-border rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="p-4 border-b border-default-border flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-muted-text absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search SKU, product, category, supplier..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-secondary-bg border border-default-border text-[13px] text-primary-text placeholder:text-muted-text focus:border-brand-blue focus:ring-2 focus:ring-light-blue-surface focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {STOCK_FILTERS.map((filter) => {
              const active = stockFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setStockFilter(filter)}
                  className={`h-8 px-3 rounded-lg text-[12px] font-semibold transition-colors ${
                    active
                      ? 'bg-brand-blue text-white'
                      : 'bg-secondary-bg text-secondary-text hover:text-primary-text'
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        </div>

        <DataTable
          data={filteredProducts}
          columns={columns}
          pageSize={7}
          onRowClick={(product) => {
            setDetailUploadError('');
            setDetailSku(product.sku);
          }}
          emptyMessage="No inventory items match your search or stock filter."
        />
      </section>

      {/* Product Detail Modal */}
      <Modal
        open={Boolean(detailProduct)}
        onClose={() => {
          setDetailSku(null);
          setDetailUploadError('');
        }}
        title={detailProduct?.name ?? 'Product Details'}
        description={
          detailProduct
            ? `${detailProduct.sku} · ${detailProduct.category}`
            : undefined
        }
        maxWidthClass="max-w-[600px]"
      >
        {detailProduct && (() => {
          const status = getStockStatus(detailProduct);
          const statusTone =
            status === 'Healthy' ? 'success' : status === 'Low Stock' ? 'warning' : 'danger';
          const suggestedQty = getSuggestedReorderQty(detailProduct);

          return (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row gap-5 items-start">
                <div className="flex flex-col items-start gap-2.5 shrink-0">
                  <ProductThumbnail
                    src={detailProduct.imageUrl}
                    alt={detailProduct.name}
                    size="lg"
                  />
                  <input
                    ref={detailFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleDetailImageChange}
                    className="sr-only"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => detailFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-default-border bg-card-bg hover:bg-secondary-bg text-[12px] font-medium text-primary-text transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5 text-brand-blue-dark" />
                      <span>{detailProduct.imageUrl ? 'Replace' : 'Upload photo'}</span>
                    </button>
                    {detailProduct.imageUrl && (
                      <button
                        type="button"
                        onClick={() => updateProductImage(detailProduct.sku, undefined)}
                        className="h-8 px-2.5 rounded-lg text-[12px] font-medium text-danger hover:bg-danger-surface/60 transition-colors"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {detailUploadError && (
                    <p role="alert" className="text-[12px] font-medium text-danger max-w-[176px]">
                      {detailUploadError}
                    </p>
                  )}
                </div>

                <div className="flex-1 w-full space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge label={status} tone={statusTone} />
                    <span className="text-[12px] text-secondary-text">
                      Supplier: <strong className="text-primary-text">{detailProduct.supplier || 'Direct distributor'}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-[13px]">
                    <div className="rounded-lg bg-secondary-bg p-3 border border-default-border">
                      <p className="text-[11px] font-medium text-secondary-text">Stock on Hand</p>
                      <p className="text-[20px] font-bold text-primary-text tabular-nums mt-0.5">
                        {detailProduct.qty}
                      </p>
                      <p className="text-[11px] text-muted-text tabular-nums">
                        Minimum level: {detailProduct.min}
                      </p>
                    </div>
                    <div className="rounded-lg bg-secondary-bg p-3 border border-default-border">
                      <p className="text-[11px] font-medium text-secondary-text">Unit Cost</p>
                      <p className="text-[20px] font-bold text-primary-text tabular-nums mt-0.5">
                        {formatBDT(detailProduct.cost, activeBusiness.currencySymbol)}
                      </p>
                      <p className="text-[11px] text-muted-text tabular-nums">
                        Total value: {formatBDT(detailProduct.qty * detailProduct.cost, activeBusiness.currencySymbol)}
                      </p>
                    </div>
                  </div>

                  {suggestedQty > 0 && (
                    <div className="rounded-lg bg-warning-surface/55 border border-warning/25 p-3 text-[12px] space-y-2">
                      <p className="font-semibold text-on-warning-surface">
                        Reorder recommended: +{suggestedQty} units
                      </p>
                      <p className="text-secondary-text tabular-nums">
                        Brings stock to {detailProduct.qty + suggestedQty} units (estimated purchase cost{' '}
                        <span className="font-semibold text-primary-text">
                          {formatBDT(suggestedQty * detailProduct.cost, activeBusiness.currencySymbol)}
                        </span>
                        ).
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-default-border flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate(`/pricing?sku=${encodeURIComponent(detailProduct.sku)}`)}
                  className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-default-border bg-card-bg hover:bg-secondary-bg text-[13px] font-medium text-primary-text transition-colors"
                >
                  <Calculator className="w-4 h-4 text-brand-blue-dark" />
                  <span>Model Pricing</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => restockProduct(detailProduct.sku, 10)}
                    className="h-9 px-3.5 rounded-lg bg-light-blue-surface text-light-on-primary-container hover:bg-brand-blue hover:text-white text-[13px] font-semibold transition-colors"
                  >
                    +10 Restock
                  </button>
                  {suggestedQty > 10 && (
                    <button
                      type="button"
                      onClick={() => restockProduct(detailProduct.sku, suggestedQty)}
                      className="h-9 px-3.5 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-[13px] font-semibold transition-colors"
                    >
                      Restock +{suggestedQty}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Add Product Modal */}
      <Modal
        open={showAddModal}
        onClose={closeAddModal}
        title="Add New Product"
        description="Register a new SKU with stock threshold, unit cost, and optional product image."
      >
        <form onSubmit={handleSubmit(handleAddProduct)} className="space-y-4">
          {/* Image Upload & Preview */}
          <div className="flex items-center gap-4 p-3.5 rounded-xl bg-secondary-bg border border-default-border">
            <ProductThumbnail src={uploadPreview} alt="Product preview" size="sm" />
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-primary-text">
                Product Thumbnail (Optional)
              </p>
              <p className="text-[11px] text-secondary-text">
                JPG, PNG, or WebP up to 2 MB. Displayed in the inventory table and product details.
              </p>
              {uploadError && (
                <p role="alert" className="text-[12px] font-medium text-danger mt-1">
                  {uploadError}
                </p>
              )}
            </div>
            <input
              ref={addFileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAddImageChange}
              className="sr-only"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => addFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-card-bg border border-default-border hover:border-brand-blue text-[12px] font-semibold text-primary-text transition-colors"
              >
                <Upload className="w-3.5 h-3.5 text-brand-blue-dark" />
                <span>{uploadPreview ? 'Change' : 'Upload'}</span>
              </button>
              {uploadPreview && (
                <button
                  type="button"
                  aria-label="Remove uploaded image"
                  onClick={() => {
                    setUploadPreview(undefined);
                    setUploadError('');
                  }}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted-text hover:text-danger hover:bg-danger-surface/60 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <FormField label="Product Name" error={errors.name?.message}>
            <input
              type="text"
              placeholder="e.g., 65W USB-C Fast Charger"
              className={INPUT_CLASS}
              {...register('name')}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Category" error={errors.category?.message}>
              <input
                type="text"
                placeholder="e.g., Accessories"
                className={INPUT_CLASS}
                {...register('category')}
              />
            </FormField>

            <FormField label="Supplier (Optional)" error={errors.supplier?.message}>
              <input
                type="text"
                placeholder="e.g., Walton Wholesale"
                className={INPUT_CLASS}
                {...register('supplier')}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Initial Stock" error={errors.qty?.message}>
              <input
                type="number"
                min={0}
                className={`${INPUT_CLASS} tabular-nums`}
                {...register('qty')}
              />
            </FormField>
            <FormField label="Min Level" error={errors.min?.message}>
              <input
                type="number"
                min={1}
                className={`${INPUT_CLASS} tabular-nums`}
                {...register('min')}
              />
            </FormField>
            <FormField label="Unit Cost (৳)" error={errors.cost?.message}>
              <input
                type="number"
                min={1}
                className={`${INPUT_CLASS} tabular-nums`}
                {...register('cost')}
              />
            </FormField>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={closeAddModal}
              className="h-10 px-4 rounded-lg border border-default-border bg-card-bg hover:bg-secondary-bg text-[13px] font-medium text-primary-text"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-[13px] font-semibold disabled:opacity-60"
            >
              <PackagePlus className="w-4 h-4" />
              <span>Save Product</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
