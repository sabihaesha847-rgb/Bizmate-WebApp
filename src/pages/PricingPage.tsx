import {useEffect, useMemo, useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {type ColumnDef} from '@tanstack/react-table';
import {z} from 'zod';
import {BreakEvenLineChart} from '../components/Charts';
import {DataTable} from '../components/DataTable';
import {FormField, INPUT_CLASS} from '../components/FormField';
import {Calculator, ChevronDown, Trash2, TrendingUp} from '../components/Icons';
import {ProductThumbnail} from '../components/ProductThumbnail';
import {useWorkspace} from '../hooks/useWorkspace';
import type {SavedPricing} from '../types/business';
import {formatBDT, formatDisplayDate} from '../utils/formatters';
import {pricingSchema} from '../utils/validation';

type PricingFormValues = z.infer<typeof pricingSchema>;

export function PricingPage() {
  const {activeBusiness, savePricing, deletePricing} = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showFormulas, setShowFormulas] = useState(false);
  const [selectedSku, setSelectedSku] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: {errors},
  } = useForm<PricingFormValues>({
    resolver: zodResolver(pricingSchema) as never,
    defaultValues: {
      productName: 'Anker Soundcore R50i',
      fixedCost: 45000,
      variableCost: 1450,
      marginPct: 30,
      expectedQty: 200,
    },
    mode: 'onChange',
  });

  useEffect(() => {
    const skuParam = searchParams.get('sku');
    if (!skuParam) return;
    const match = activeBusiness.products.find((p) => p.sku === skuParam);
    if (match) {
      setSelectedSku(match.sku);
      setValue('productName', match.name, {shouldValidate: true});
      setValue('variableCost', match.cost, {shouldValidate: true});
    }
    const next = new URLSearchParams(searchParams);
    next.delete('sku');
    setSearchParams(next, {replace: true});
  }, [activeBusiness.products, searchParams, setSearchParams, setValue]);

  const handleLoadSku = (sku: string) => {
    setSelectedSku(sku);
    const match = activeBusiness.products.find((p) => p.sku === sku);
    if (match) {
      setValue('productName', match.name, {shouldValidate: true});
      setValue('variableCost', match.cost, {shouldValidate: true});
    }
  };

  const watched = watch();
  const fixedCost = Number(watched.fixedCost) || 0;
  const variableCost = Number(watched.variableCost) || 0;
  const marginPct = Math.min(94, Math.max(1, Number(watched.marginPct) || 1));
  const expectedQty = Math.max(1, Number(watched.expectedQty) || 1);

  const calc = useMemo(() => {
    const sellingPrice = Math.round(variableCost / (1 - marginPct / 100));
    const unitProfit = sellingPrice - variableCost;
    const markupPct = variableCost > 0 ? (unitProfit / variableCost) * 100 : 0;
    const breakEvenQty = unitProfit > 0 ? Math.ceil(fixedCost / unitProfit) : 0;
    const expectedRevenue = sellingPrice * expectedQty;
    const totalCost = fixedCost + variableCost * expectedQty;
    const totalProfit = expectedRevenue - totalCost;
    const roiPct = totalCost > 0 ? (totalProfit / totalCost) * 100 : 0;

    return {
      sellingPrice,
      unitProfit,
      markupPct,
      breakEvenQty,
      expectedRevenue,
      totalCost,
      totalProfit,
      roiPct,
    };
  }, [expectedQty, fixedCost, marginPct, variableCost]);

  const chartData = useMemo(() => {
    const maxUnits = Math.max(expectedQty, calc.breakEvenQty * 1.5, 20);
    const step = Math.max(1, Math.ceil(maxUnits / 8));
    const points: Array<{units: number; revenue: number; cost: number}> = [];
    for (let u = 0; u <= maxUnits; u += step) {
      points.push({
        units: u,
        revenue: u * calc.sellingPrice,
        cost: fixedCost + u * variableCost,
      });
    }
    return points;
  }, [calc.breakEvenQty, calc.sellingPrice, expectedQty, fixedCost, variableCost]);

  const onSave = (values: PricingFormValues) => {
    savePricing({
      productName: values.productName,
      fixedCost: values.fixedCost,
      variableCost: values.variableCost,
      marginPct: values.marginPct,
      expectedQty: values.expectedQty,
      sellingPrice: calc.sellingPrice,
      breakEvenQty: calc.breakEvenQty,
      totalProfit: calc.totalProfit,
    });
  };

  const columns = useMemo<ColumnDef<SavedPricing, unknown>[]>(
    () => [
      {
        accessorKey: 'productName',
        header: 'Product Scenario',
        cell: ({row}) => (
          <div className="flex flex-col">
            <span className="font-medium text-primary-text">{row.original.productName}</span>
            <span className="text-[11px] text-muted-text">
              Saved {formatDisplayDate(row.original.savedAt)}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'variableCost',
        header: 'Unit Cost',
        meta: {align: 'right'},
        cell: ({row}) => (
          <span className="tabular-nums text-secondary-text">
            {formatBDT(row.original.variableCost, activeBusiness.currencySymbol)}
          </span>
        ),
      },
      {
        accessorKey: 'sellingPrice',
        header: 'Selling Price',
        meta: {align: 'right'},
        cell: ({row}) => (
          <span className="font-semibold tabular-nums text-primary-text">
            {formatBDT(row.original.sellingPrice, activeBusiness.currencySymbol)}
          </span>
        ),
      },
      {
        accessorKey: 'marginPct',
        header: 'Margin',
        meta: {align: 'right'},
        cell: ({row}) => (
          <span className="tabular-nums text-primary-text">{row.original.marginPct}%</span>
        ),
      },
      {
        accessorKey: 'breakEvenQty',
        header: 'Break-Even',
        meta: {align: 'right'},
        cell: ({row}) => (
          <span className="tabular-nums text-primary-text">
            {row.original.breakEvenQty} units
          </span>
        ),
      },
      {
        accessorKey: 'totalProfit',
        header: 'Est. Profit',
        meta: {align: 'right'},
        cell: ({row}) => (
          <span
            className={`font-semibold tabular-nums ${
              row.original.totalProfit >= 0 ? 'text-success' : 'text-danger'
            }`}
          >
            {formatBDT(row.original.totalProfit, activeBusiness.currencySymbol)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        meta: {align: 'right'},
        cell: ({row}) => (
          <button
            type="button"
            aria-label={`Delete ${row.original.productName}`}
            onClick={() => deletePricing(row.original.id)}
            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-muted-text hover:text-danger hover:bg-danger-surface/60 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        ),
      },
    ],
    [activeBusiness.currencySymbol, deletePricing],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] leading-[34px] font-bold tracking-tight text-primary-text">
          Pricing &amp; Profitability Calculator
        </h1>
        <p className="text-[14px] text-secondary-text mt-1">
          Model target gross margins, break-even volume, and expected net profit in BDT before launching a product line.
        </p>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Input Form */}
        <form
          onSubmit={handleSubmit(onSave)}
          className="xl:col-span-5 bg-card-bg border border-default-border rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col gap-4"
        >
          <div className="flex items-center gap-2.5 pb-2 border-b border-default-border">
            <div className="w-9 h-9 rounded-lg bg-light-blue-surface text-light-on-primary-container flex items-center justify-center">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[16px] font-semibold text-primary-text">Cost &amp; Margin Inputs</h2>
              <p className="text-[12px] text-secondary-text">Values recalculate live as you type</p>
            </div>
          </div>

          <FormField
            label="Load Cost from Inventory (Optional)"
            hint="Select a tracked SKU to auto-fill its current unit cost."
          >
            <select
              value={selectedSku}
              onChange={(e) => handleLoadSku(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">Custom product / manual entry</option>
              {activeBusiness.products.map((p) => (
                <option key={p.sku} value={p.sku}>
                  {p.name} — {formatBDT(p.cost, activeBusiness.currencySymbol)} / unit
                </option>
              ))}
            </select>
          </FormField>

          {selectedSku && (() => {
            const loaded = activeBusiness.products.find((p) => p.sku === selectedSku);
            if (!loaded) return null;
            return (
              <div className="flex items-center gap-3 p-2.5 rounded-lg bg-secondary-bg border border-default-border">
                <ProductThumbnail src={loaded.imageUrl} alt={loaded.name} size="sm" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-primary-text truncate">
                    {loaded.name}
                  </p>
                  <p className="text-[11px] text-secondary-text tabular-nums">
                    {loaded.sku} · Unit cost {formatBDT(loaded.cost, activeBusiness.currencySymbol)} · {loaded.qty} in stock
                  </p>
                </div>
              </div>
            );
          })()}

          <FormField label="Product or Campaign Name" error={errors.productName?.message}>
            <input
              type="text"
              placeholder="e.g., Inverter AC 1.5 Ton"
              className={INPUT_CLASS}
              {...register('productName')}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Monthly Fixed Cost (৳)" error={errors.fixedCost?.message}>
              <input
                type="number"
                min={0}
                className={`${INPUT_CLASS} tabular-nums`}
                {...register('fixedCost')}
              />
            </FormField>
            <FormField label="Variable Cost / Unit (৳)" error={errors.variableCost?.message}>
              <input
                type="number"
                min={0}
                className={`${INPUT_CLASS} tabular-nums`}
                {...register('variableCost')}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Target Gross Margin (%)" error={errors.marginPct?.message}>
              <input
                type="number"
                min={1}
                max={94}
                className={`${INPUT_CLASS} tabular-nums`}
                {...register('marginPct')}
              />
            </FormField>
            <FormField label="Expected Monthly Units" error={errors.expectedQty?.message}>
              <input
                type="number"
                min={1}
                className={`${INPUT_CLASS} tabular-nums`}
                {...register('expectedQty')}
              />
            </FormField>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowFormulas((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-blue-dark hover:underline"
            >
              <span>{showFormulas ? 'Hide formulas' : 'Show formulas'}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${showFormulas ? 'rotate-180' : ''}`}
              />
            </button>

            <button
              type="submit"
              className="h-10 px-4 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-[13px] font-semibold transition-colors"
            >
              Save Calculation
            </button>
          </div>

          {showFormulas && (
            <div className="rounded-lg bg-secondary-bg border border-default-border p-3.5 text-[12px] text-secondary-text space-y-1.5">
              <p>
                <span className="font-semibold text-primary-text">Selling Price:</span> Variable Cost ÷
                (1 − Margin %)
              </p>
              <p>
                <span className="font-semibold text-primary-text">Break-Even Units:</span> Fixed Cost ÷
                (Selling Price − Variable Cost)
              </p>
              <p>
                <span className="font-semibold text-primary-text">Net Profit:</span> (Selling Price ×
                Units) − (Fixed Cost + Variable Cost × Units)
              </p>
            </div>
          )}
        </form>

        {/* Results & Break-Even Chart */}
        <div className="xl:col-span-7 flex flex-col gap-5">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                label: 'Recommended Price',
                value: formatBDT(calc.sellingPrice, activeBusiness.currencySymbol),
                sub: `${calc.markupPct.toFixed(1)}% markup on cost`,
                accent: 'text-primary-text',
              },
              {
                label: 'Profit per Unit',
                value: formatBDT(calc.unitProfit, activeBusiness.currencySymbol),
                sub: `${marginPct}% gross margin`,
                accent: 'text-brand-blue-dark',
              },
              {
                label: 'Break-Even Point',
                value: `${calc.breakEvenQty} units`,
                sub: 'Covers monthly fixed cost',
                accent: 'text-primary-text',
              },
              {
                label: 'Projected Revenue',
                value: formatBDT(calc.expectedRevenue, activeBusiness.currencySymbol),
                sub: `For ${expectedQty} units sold`,
                accent: 'text-primary-text',
              },
              {
                label: 'Expected Net Profit',
                value: formatBDT(calc.totalProfit, activeBusiness.currencySymbol),
                sub: calc.totalProfit >= 0 ? 'Profitable scenario' : 'Below break-even',
                accent: calc.totalProfit >= 0 ? 'text-success' : 'text-danger',
              },
              {
                label: 'Estimated ROI',
                value: `${calc.roiPct.toFixed(1)}%`,
                sub: `On ${formatBDT(calc.totalCost, activeBusiness.currencySymbol)} total cost`,
                accent: calc.roiPct >= 0 ? 'text-success' : 'text-danger',
              },
            ].map((metric) => (
              <div
                key={metric.label}
                className="bg-card-bg border border-default-border rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
              >
                <p className="text-[12px] font-medium text-secondary-text">{metric.label}</p>
                <p className={`text-[22px] font-bold tabular-nums mt-1 ${metric.accent}`}>
                  {metric.value}
                </p>
                <p className="text-[11px] text-muted-text mt-0.5">{metric.sub}</p>
              </div>
            ))}
          </div>

          <section className="bg-card-bg border border-default-border rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-brand-blue" />
                <h2 className="text-[16px] font-semibold text-primary-text">
                  Break-Even Analysis Curve
                </h2>
              </div>
              <div className="flex items-center gap-4 text-[12px] text-secondary-text">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-success" /> Revenue
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-danger" /> Total Cost
                </span>
              </div>
            </div>
            <BreakEvenLineChart
              data={chartData}
              breakEvenQty={calc.breakEvenQty}
              currencySymbol={activeBusiness.currencySymbol}
            />
          </section>
        </div>
      </div>

      {/* Saved Scenarios Table */}
      <section className="bg-card-bg border border-default-border rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-6 py-4 border-b border-default-border flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold text-primary-text">Saved Scenarios</h2>
            <p className="text-[12px] text-secondary-text">
              Compare product pricing models across {activeBusiness.name}
            </p>
          </div>
          <span className="text-[12px] font-medium text-secondary-text tabular-nums">
            {activeBusiness.savedPricings.length} saved
          </span>
        </div>
        <DataTable
          data={activeBusiness.savedPricings}
          columns={columns}
          pageSize={5}
          emptyMessage="No saved pricing calculations yet. Save a scenario above to compare options."
        />
      </section>
    </div>
  );
}
