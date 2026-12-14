<script lang="ts">
	import type { PageProps } from './$types';
	import DataTable from '#lib/components/DataTable.svelte';
	import { columns } from './columns';
	import type { AugmentedUser } from '#lib/api/model/user.js';
	import { goto } from '$app/navigation';
	import type { ColumnVisibilityState, SortingState } from '@tanstack/svelte-table';
	import { resolve } from '$app/paths';
	import AddUserSheet from './AddUserSheet.svelte';
	import Crumbs from './Crumbs.svelte';
	import DataTableColumnFilter from '#lib/components/DataTableColumnFilter.svelte';

	let { data }: PageProps = $props();

	const initialColumnVisibility: ColumnVisibilityState = {
		wikiName: false,
		locked: false,
		notes: false,
		instructorQualifications: false
	};

	let initialSortingState: SortingState = [
		{
			id: 'isAdmin',
			desc: true
		},
		{
			id: 'firstName',
			desc: false
		}
	];

	let qualificationOptions = $derived.by(() => {
		return data.qualifications.map((q) => {
			return { label: q.name, value: q.id };
		});
	});

	function rowClick(data: AugmentedUser) {
		goto(
			resolve('/admin/user/[id]', {
				id: data.id
			})
		);
	}
</script>

<DataTable
	{columns}
	data={data.augmentedUsers}
	{initialColumnVisibility}
	{initialSortingState}
	onRowSelect={rowClick}
>
	{#snippet breadCrumbs()}
		<Crumbs />
	{/snippet}
	{#snippet columnFilterSnippet({ columnFiltersAtom })}
		<DataTableColumnFilter
			{columnFiltersAtom}
			columnId="memberQualifications"
			title="Qualification"
			options={qualificationOptions}
		/>
		<DataTableColumnFilter
			{columnFiltersAtom}
			columnId="instructorQualifications"
			title="Instructor"
			options={qualificationOptions}
		/>
	{/snippet}
	{#snippet addButton()}
		<AddUserSheet />
	{/snippet}
</DataTable>
