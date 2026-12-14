<script lang="ts">
	import type { PageProps } from './$types';
	import DataTable from '#lib/components/DataTable.svelte';
	import { columns } from './columns';
	import { goto } from '$app/navigation';
	import type { ColumnVisibilityState, SortingState } from '@tanstack/svelte-table';
	import type { AugmentedTool } from '#lib/api/model/tool.js';
	import { resolve } from '$app/paths';
	import Crumbs from './Crumbs.svelte';
	import AddToolSheet from './AddToolSheet.svelte';

	let { data }: PageProps = $props();

	const initialColumnVisibility: ColumnVisibilityState = {
		requires2FA: false,
		time: false,
		idleState: false,
		notes: false,
		wikiLink: false
	};

	let initialSortingState: SortingState = [
		{
			id: 'name',
			desc: false
		}
	];

	function rowClick(data: AugmentedTool) {
		goto(
			resolve('/admin/tool/[id]', {
				id: data.id
			})
		);
	}
</script>

<DataTable
	{columns}
	data={data.augmentedTools}
	{initialColumnVisibility}
	{initialSortingState}
	onRowSelect={rowClick}
	columnFilterSnippet={null}
>
	{#snippet breadCrumbs()}
		<Crumbs />
	{/snippet}
	{#snippet addButton()}
		<AddToolSheet qualifications={data.qualifications} />
	{/snippet}
</DataTable>
