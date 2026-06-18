import * as React from 'react';

type AnyObject = Record<string, any>;

export interface TableColumn<T extends AnyObject> {
    header: string;
    accessor: string;
    cell?: (value: any, row: T) => React.ReactNode;
}

export interface TableProps<T extends AnyObject> {
    columns: TableColumn<T>[];
    data: T[];
    onRowClick?: (row: T) => void;
    className?: string;
}

export function Table<T extends AnyObject>({ columns, data, onRowClick, className = '' }: TableProps<T>) {
    return (
        <div className={`overflow-x-auto ${className}`}>
            <table className="min-w-full divide-y divide-slate-200 bg-white text-sm">
                <thead className="bg-slate-50">
                    <tr>
                        {columns.map((col) => (
                            <th
                                key={col.accessor}
                                className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600"
                            >
                                {col.header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                    {data.map((row, rowIndex) => (
                        <tr
                            key={rowIndex}
                            className={onRowClick ? 'cursor-pointer hover:bg-slate-50' : undefined}
                            onClick={() => onRowClick?.(row)}
                        >
                            {columns.map((col) => {
                                const value = row[col.accessor];
                                return (
                                    <td key={col.accessor} className="px-4 py-3 align-top text-slate-700">
                                        {col.cell ? col.cell(value, row) : value}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
