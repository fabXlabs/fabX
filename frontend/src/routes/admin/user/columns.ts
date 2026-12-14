import { createColumnHelper, renderComponent } from '@tanstack/svelte-table';
import type { DataTableFeatures } from '#lib/components/DataTableFeatures.ts';
import type { AugmentedUser } from '#lib/api/model/user.ts';
import AdminShield from '../user/AdminShield.svelte';
import QualificationTagList from '#lib/components/QualificationTagList.svelte';

const columnHelper = createColumnHelper<DataTableFeatures, AugmentedUser>();

export const columns = columnHelper.columns([
	{
		accessorKey: 'isAdmin',
		header: '',
		cell: ({ row }) => {
			return renderComponent(AdminShield, { isAdmin: row.original.isAdmin });
		},
		enableHiding: false
	},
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
		accessorKey: 'locked',
		header: 'Locked'
	},
	{
		accessorKey: 'notes',
		header: 'Notes'
	},
	{
		accessorKey: 'memberQualifications',
		header: 'Qualifications',
		cell: ({ row }) => {
			return renderComponent(QualificationTagList, {
				qualifications: row.original.memberQualifications
			});
		},
		filterFn: (row, columnId, filterValue) => {
			const fV = filterValue as Array<string>;
			return fV.every((v) => !!row.original.memberQualifications.find((q) => q.id === v));
		}
	},
	{
		accessorKey: 'instructorQualifications',
		header: 'Instructor',
		cell: ({ row }) => {
			return renderComponent(QualificationTagList, {
				qualifications: row.original.instructorQualifications || []
			});
		},
		filterFn: (row, columnId, filterValue) => {
			const fV = filterValue as Array<string>;
			return fV.every(
				(v) => !!row.original.instructorQualifications?.find((q) => q.id === v)
			);
		}
	}
]);
