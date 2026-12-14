<script lang="ts">
	import type { PageProps } from './$types';
	import DataTable from '#lib/components/DataTable.svelte';
	import { columns } from './columns';
	import type { SortingState } from '@tanstack/svelte-table';
	import Crumbs from './Crumbs.svelte';

	let { data }: PageProps = $props();

	let initialSortingState: SortingState = [
		{
			id: 'firstName',
			desc: false
		}
	];
</script>

<DataTable {columns} data={data.users} {initialSortingState}>
	{#snippet breadCrumbs()}
		<Crumbs />
	{/snippet}
</DataTable>
