import { Match } from 'effect'

import { displayPath } from './FileNavigation'
import type { Action, AppState } from './ReviewApp'
import { useReviewPalette } from './ReviewTheme'

export function ReviewHeader({
  state,
  dispatch,
}: {
  readonly state: AppState
  readonly dispatch: (action: Action) => void
}) {
  const palette = useReviewPalette()

  const title = state.review
    ? Match.value(state.review).pipe(
        Match.when(
          { mode: 'branch' },
          ({ review }) => `${review.headBranch} → ${review.baseBranch}`,
        ),
        Match.when(
          { mode: 'live' },
          ({ review }) => `live · attached HEAD ${review.baseCommit.slice(0, 8)}`,
        ),
        Match.exhaustive,
      )
    : 'Waiting for repositories'

  const description =
    state.review?.mode === 'live'
      ? `${displayPath(state.review.review.root.split('/').at(-1) ?? '')} · ${state.repositories.length} repos`
      : 'editable workspace vs merge base'

  const unread = state.repositories.filter((repository) => repository.unread).length

  return (
    <text
      height={1}
      fg={palette.text}
      wrapMode="none"
      truncate
      onMouseDown={() => dispatch({ type: 'repositories' })}
    >
      {` duff  ${title}  ·  ${description}${unread ? `  ·  ${unread} updated elsewhere` : ''}`}
    </text>
  )
}
