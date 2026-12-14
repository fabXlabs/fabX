import { createColumnHelper, renderComponent } from '@tanstack/svelte-table';
import type { User } from '#lib/api/model/user.js';
import DataTableActions from './DataTableActions.svelte';
import type { DataTableFeatures } from '#lib/components/DataTableFeatures.ts';

const columnHelper = createColumnHelper<DataTableFeatures, User>();

export const columns = columnHelper.columns([
	{
		accessorKey: 'firstName',
		header: 'First Name',
		enableSorting: true
	},
	{
		accessorKey: 'lastName',
		header: 'Last Name',
		enableSorting: true
	},
	{
		accessorKey: 'wikiName',
		header: 'Wiki Name'
	},
	{
		id: 'actions',
		cell: ({ row }) => {
			return renderComponent(DataTableActions, { user: row.original });
		},
		enableHiding: false
	}
]);
