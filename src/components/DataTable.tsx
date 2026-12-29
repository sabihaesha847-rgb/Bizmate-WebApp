import {useState} from 'react';
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import {ArrowUpDown, ChevronLeft, ChevronRight} from './Icons';

interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  pageSize?: number;
  loading?: boolean;
  emptyMessage?: string;
  selectedRowPredicate?: (row: TData) => boolean;
  onRowClick?: (row: TData) => void;
}

export function DataTable<TData>({
  data,
  columns,
  pageSize = 6,
  loading = false,
  emptyMessage = 'No records match your current filters.',
  selectedRowPredicate,
  onRowClick,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);

  const table = useReactTable({
    data,
    columns,
    state: {sorting},
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {pageSize},
    },
  });

  const rows = table.getRowModel().rows;
  const pageIndex = table.getState().pagination.pageIndex;
  const totalCount = data.length;
  const start = totalCount === 0 ? 0 : pageIndex * pageSize + 1;
  const end = Math.min(totalCount, (pageIndex + 1) * pageSize);

  return (
    <div className="flex flex-col">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-secondary-bg border-b border-default-border">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const meta = header.column.columnDef.meta as {align?: 'right' | 'left'} | undefined;
                  return (
                    <th
                      key={header.id}
                      className={`py-3 px-4 text-[12px] font-semibold text-secondary-text whitespace-nowrap ${
                        meta?.align === 'right' ? 'text-right' : 'text-left'
                      }`}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className={`inline-flex items-center gap-1 hover:text-primary-text transition-colors ${
                            meta?.align === 'right' ? 'flex-row-reverse' : ''
                          }`}
                        >
                          <span>
                            {flexRender(header.column.columnDef.header, header.getContext())}
                          </span>
                          <ArrowUpDown className="w-3 h-3 text-muted-text" />
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody className="divide-y divide-default-border">
            {loading ? (
              Array.from({length: 4}).map((_, idx) => (
                <tr key={`skeleton-${idx}`}>
                  {columns.map((_c, cIdx) => (
                    <td key={cIdx} className="py-3.5 px-4">
                      <div className="h-4 rounded bg-secondary-bg animate-pulse w-3/4" />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-10 px-4 text-center text-[13px] text-secondary-text"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const isSelected = selectedRowPredicate?.(row.original) ?? false;
                return (
                  <tr
                    key={row.id}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    className={`transition-colors ${
                      onRowClick ? 'cursor-pointer' : ''
                    } ${isSelected ? 'bg-secondary-bg' : 'hover:bg-secondary-bg/70'}`}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const meta = cell.column.columnDef.meta as {align?: 'right' | 'left'} | undefined;
                      return (
                        <td
                          key={cell.id}
                          className={`py-3 px-4 text-[13px] ${
                            meta?.align === 'right' ? 'text-right' : 'text-left'
                          }`}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar */}
      {totalCount > pageSize && (
        <div className="px-4 py-3 border-t border-default-border flex flex-wrap items-center justify-between gap-3 bg-card-bg">
          <p className="text-[12px] text-secondary-text tabular-nums">
            Showing <span className="font-medium text-primary-text">{start}–{end}</span> of{' '}
            <span className="font-medium text-primary-text">{totalCount}</span> records
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-default-border text-[12px] font-medium text-primary-text hover:bg-secondary-bg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <span className="px-2 text-[12px] text-secondary-text tabular-nums">
              Page {pageIndex + 1} / {table.getPageCount()}
            </span>
            <button
              type="button"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-default-border text-[12px] font-medium text-primary-text hover:bg-secondary-bg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
