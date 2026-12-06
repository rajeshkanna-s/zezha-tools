import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationState<T> {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    startIndex: number;
    endIndex: number;
    pagedItems: T[];
    setPage: React.Dispatch<React.SetStateAction<number>>;
    setPageSize: React.Dispatch<React.SetStateAction<number>>;
}

/**
 * Slices large read-only datasets into responsive pages while preserving full filtered datasets for exports.
 */
export function useRawDataPagination<T>(items: T[], defaultPageSize = 50): PaginationState<T> {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(defaultPageSize);

    useEffect(() => {
        setPage(1);
    }, [items.length, pageSize]);

    const totalItems = items.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const startIndex = totalItems === 0 ? 0 : (safePage - 1) * pageSize;
    const endIndex = Math.min(startIndex + pageSize, totalItems);

    const pagedItems = useMemo(
        () => items.slice(startIndex, endIndex),
        [items, startIndex, endIndex]
    );

    return {
        page: safePage,
        pageSize,
        totalItems,
        totalPages,
        startIndex,
        endIndex,
        pagedItems,
        setPage,
        setPageSize,
    };
}

interface RawDataPaginationBarProps {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    startIndex: number;
    endIndex: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
    sourceLabel?: string;
    totalAllCount?: number;
}

export const RawDataPaginationBar: React.FC<RawDataPaginationBarProps> = ({
    page,
    pageSize,
    totalItems,
    totalPages,
    startIndex,
    endIndex,
    onPageChange,
    onPageSizeChange,
    sourceLabel,
    totalAllCount,
}) => {
    return (
        <div className="p-4 border-t border-gray-100 bg-gray-50 flex flex-wrap justify-between items-center gap-3 text-sm text-gray-500">
            <span>
                {totalItems > 0
                    ? `Showing ${startIndex + 1}–${endIndex} of ${totalItems} records`
                    : 'Showing 0 records'}
                {typeof totalAllCount === 'number' && totalAllCount !== totalItems ? ` (filtered from ${totalAllCount})` : ''}
            </span>

            <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs">
                    <span>Rows:</span>
                    <select
                        aria-label="Rows per page"
                        value={pageSize}
                        onChange={(e) => onPageSizeChange(Number(e.target.value))}
                        className="px-2 py-1 border border-gray-200 rounded-lg bg-white text-gray-700 text-xs focus:outline-none focus:border-indigo-500"
                    >
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                    </select>
                </label>

                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        aria-label="Previous page"
                        disabled={page <= 1}
                        onClick={() => onPageChange(Math.max(1, page - 1))}
                        className="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="px-2.5 py-1 text-xs font-mono font-medium bg-white border border-gray-200 rounded-lg text-gray-700">
                        {page} / {totalPages}
                    </span>
                    <button
                        type="button"
                        aria-label="Next page"
                        disabled={page >= totalPages}
                        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
                        className="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>

                {sourceLabel && (
                    <span className="font-mono text-xs bg-white px-2 py-1 border border-gray-200 rounded">
                        {sourceLabel}
                    </span>
                )}
            </div>
        </div>
    );
};
