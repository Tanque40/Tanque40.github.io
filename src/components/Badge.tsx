import type { Status } from '@/data/projects'

export function Badge({ status }: { status?: Status }) {
	if (!status) return null
	return (
		<span
			className={`inline-block rounded-sm px-2 py-0.5 text-sm font-semibold whitespace-nowrap text-obsidiana ${
				status === 'Incompleto' ? 'bg-ocre' : 'bg-turquesa'
			}`}
		>
			{status}
		</span>
	)
}
