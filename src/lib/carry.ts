import { tick } from 'svelte';

/** Run a change that swaps the menu for the board (or back) so that whatever both screens show,
 *  matched by `view-transition-name`, moves from one place to the other. Browsers without view
 *  transitions just switch. */
export function carry(change: () => void) {
	if (typeof document === 'undefined' || !document.startViewTransition) return change();
	document.startViewTransition(async () => {
		change();
		await tick();
	});
}
