<script lang="ts" generics="TData extends RowData">
	import {
		type ColumnDef,
		type RowData,
		createTable,
		FlexRender,
		type SortingState,
		type ColumnFiltersState,
		type ColumnVisibilityState
	} from '@tanstack/svelte-table';
	import * as Table from '#lib/components/ui/table/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { features, type DataTableFeatures } from './DataTableFeatures.js';
	import { createAtom, useSelector } from '@tanstack/svelte-store';
	import type { Atom } from '@tanstack/svelte-store';
	import type { Snippet } from 'svelte';
	import { SlidersHorizontal, XIcon } from 'lucide-svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';

	type DataTableProps<TData extends RowData> = {
		columns: ColumnDef<DataTableFeatures, TData>[];
		data: TData[];
		initialSortingState: SortingState;
		initialColumnVisibility?: ColumnVisibilityState | null;
		onRowSelect?: ((data: TData) => void) | null;
		breadCrumbs?: Snippet | null;
		addButton?: Snippet | null;
		columnFilterSnippet?: Snippet<[{ columnFiltersAtom: Atom<ColumnFiltersState> }]> | null;
	};

	const columnFiltersAtom = createAtom<ColumnFiltersState>([]);

	const columnFilters = useSelector(columnFiltersAtom);

	let isFiltered = $derived(columnFilters.current.length > 0);

	const globalFilterAtom = createAtom<string>('');

	let {
		columns,
		data,
		initialSortingState,
		initialColumnVisibility,
		onRowSelect = null,
		breadCrumbs = null,
		addButton = null,
		columnFilterSnippet = null
	}: DataTableProps<TData> = $props();

	let rowCursor = $derived.by(() => {
		if (onRowSelect) {
			return 'cursor-pointer';
		} else {
			return 'cursor-default';
		}
	});

	const table = createTable({
		features,
		get data() {
			return data;
		},
		columns,
		initialState: {
			sorting: initialSortingState,
			columnVisibility: initialColumnVisibility || {}
		},
		atoms: {
			columnFilters: columnFiltersAtom,
			globalFilter: globalFilterAtom
		},
		globalFilterFn: 'includesString'
	});
</script>

{#if breadCrumbs}
	<div class="container mt-5 max-w-(--breakpoint-2xl) px-4 sm:px-8">
		<div class="mx-4 sm:mx-0">
			{@render breadCrumbs()}
		</div>
	</div>
{/if}

<div class="container max-w-(--breakpoint-2xl) px-0 sm:px-8">
	<div class="items-top mx-4 flex justify-between py-4 sm:mx-0">
		<div class="flex flex-wrap items-center gap-y-2 md:flex-nowrap">
			<Input
				placeholder="Search..."
				value=""
				onchange={(e) => {
					globalFilterAtom.set(String(e.currentTarget.value));
				}}
				oninput={(e) => {
					globalFilterAtom.set(String(e.currentTarget.value));
				}}
				class="mr-2 max-w-sm"
				autocorrect="off"
			/>
			{#if columnFilterSnippet}
				{@render columnFilterSnippet({ columnFiltersAtom })}
				{#if isFiltered}
					<Button
						variant="ghost"
						onclick={() => table.resetColumnFilters()}
						class="h-8 px-2 normal-case lg:px-3"
					>
						Reset
						<XIcon />
					</Button>
				{/if}
			{/if}
		</div>
		<div class="flex flex-nowrap">
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="outline" class="auto mr-2 normal-case">
							<SlidersHorizontal />
							<div>View</div>
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end">
					<DropdownMenu.Label>Toggle columns</DropdownMenu.Label>
					<DropdownMenu.Separator />
					{#each table.getAllColumns().filter((col) => col.getCanHide()) as column (column.id)}
						<DropdownMenu.CheckboxItem
							class="capitalize"
							bind:checked={() => column.getIsVisible(), (v) => column.toggleVisibility(!!v)}
						>
							{column.columnDef.header || column.id}
						</DropdownMenu.CheckboxItem>
					{/each}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
			{#if addButton}
				{@render addButton()}
			{/if}
		</div>
	</div>
	<div class="border sm:rounded-md">
		<Table.Root>
			<Table.Header>
				{#each table.getHeaderGroups() as headerGroup (headerGroup.id)}
					<Table.Row>
						{#each headerGroup.headers as header (header.id)}
							<Table.Head colspan={header.colSpan}>
								{#if !header.isPlaceholder}
									<FlexRender {header} />
								{/if}
							</Table.Head>
						{/each}
					</Table.Row>
				{/each}
			</Table.Header>
			<Table.Body>
				{#each table.getRowModel().rows as row (row.id)}
					<Table.Row class={rowCursor} onclick={() => onRowSelect?.(row.original)}>
						{#each row.getVisibleCells() as cell (cell.id)}
							<Table.Cell>
								<FlexRender {cell} />
							</Table.Cell>
						{/each}
					</Table.Row>
				{:else}
					<Table.Row>
						<Table.Cell colspan={columns.length} class="h-24 text-center">No results.</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
</div>
