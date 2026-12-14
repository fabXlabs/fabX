<script lang="ts">
	// noinspection ES6UnusedImports
	import * as Popover from '#lib/components/ui/popover/index.js';
	// noinspection ES6UnusedImports
	import * as Command from '#lib/components/ui/command/index.js';
	import { cn } from '#lib/utils.js';
	import type { Component } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { CheckIcon, CirclePlusIcon } from 'lucide-svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import type { ColumnFiltersState } from '@tanstack/svelte-table';
	import type { Atom } from '@tanstack/svelte-store';
	import { useSelector } from '@tanstack/svelte-store';

	interface Props {
		columnFiltersAtom: Atom<ColumnFiltersState>;
		columnId: string;
		title: string;
		options: {
			label: string;
			value: string;
			icon?: Component;
		}[];
	}

	let { columnFiltersAtom, columnId, title, options }: Props = $props();

	let columnFilters = useSelector(columnFiltersAtom);

	const selectedValues: SvelteSet<string> = $derived.by(() => {
		const cf = columnFilters.current.find((cf) => cf.id === columnId);

		if (cf) {
			return new SvelteSet(cf.value as string[]);
		} else {
			return new SvelteSet();
		}
	});

	function setFilter(values: string[] | undefined) {
		columnFiltersAtom.set((cf) => {
			const cfRemoved = cf.filter((cfi) => cfi.id !== columnId);

			if (values) {
				return cfRemoved.concat({
					id: columnId,
					value: values
				});
			} else {
				return cfRemoved;
			}
		});
	}
</script>

<Popover.Root>
	<Popover.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="outline" size="sm" class="mr-2 h-8 border-dashed normal-case">
				<CirclePlusIcon />
				{title}
				{#if selectedValues.size > 0}
					<Separator orientation="vertical" class="mx-2 h-4" />
					<Badge variant="secondary" class="rounded-sm px-1 font-normal lg:hidden">
						{selectedValues.size}
					</Badge>
					<div class="hidden space-x-1 lg:flex">
						{#if selectedValues.size > 2}
							<Badge variant="secondary" class="rounded-sm px-1 font-normal">
								{selectedValues.size} selected
							</Badge>
						{:else}
							{#each options.filter((opt) => selectedValues.has(opt.value)) as option (option)}
								<Badge variant="secondary" class="rounded-sm px-1 font-normal">
									{option.label}
								</Badge>
							{/each}
						{/if}
					</div>
				{/if}
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content class="w-[200px] p-0" align="start">
		<Command.Root>
			<Command.Input placeholder={title} />
			<Command.List>
				<Command.Empty>No results found.</Command.Empty>
				<Command.Group>
					{#each options as option (option)}
						{@const isSelected = selectedValues.has(option.value)}
						<Command.Item
							onSelect={() => {
								if (isSelected) {
									selectedValues.delete(option.value);
								} else {
									selectedValues.add(option.value);
								}
								const filterValues = Array.from(selectedValues);
								setFilter(filterValues.length ? filterValues : undefined);
							}}
						>
							<div
								class={cn(
									'border-primary mr-2 flex size-4 items-center justify-center rounded-sm border',
									isSelected ? 'bg-primary text-primary-foreground' : 'opacity-50 [&_svg]:invisible'
								)}
							>
								<CheckIcon class="size-4" />
							</div>
							{#if option.icon}
								{@const Icon = option.icon}
								<Icon class="text-muted-foreground" />
							{/if}

							<span>{option.label}</span>
						</Command.Item>
					{/each}
				</Command.Group>
				{#if selectedValues.size > 0}
					<Command.Separator />
					<Command.Group>
						<Command.Item onSelect={() => setFilter(undefined)} class="justify-center text-center">
							Clear filters
						</Command.Item>
					</Command.Group>
				{/if}
			</Command.List>
		</Command.Root>
	</Popover.Content>
</Popover.Root>
