import { createColumnHelper, renderComponent } from '@tanstack/svelte-table';
import type { DataTableFeatures } from '#lib/components/DataTableFeatures.ts';
import type { Qualification } from '#lib/api/model/qualification.js';
import QualificationTag from '#lib/components/QualificationTag.svelte';

const columnHelper = createColumnHelper<DataTableFeatures, Qualification>();

export const columns = columnHelper.columns([
	{
		accessorKey: 'orderNr',
		header: 'Order Nr.'
	},
	{
		accessorKey: 'name',
		header: 'Name',
		cell: ({ row }) => {
			return renderComponent(QualificationTag, { qualification: row.original });
		}
	},
	{
		accessorKey: 'description',
		header: 'Description'
	}
]);
