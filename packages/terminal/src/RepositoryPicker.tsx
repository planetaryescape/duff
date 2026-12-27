import { displayPath } from './FileNavigation'
import type { Action, AppState } from './ReviewApp'
import { useReviewPalette } from './ReviewTheme'

interface Props {
  readonly state: AppState
  readonly dispatch: (action: Action) => void
  readonly width: number
  readonly height: number
}

export function RepositoryPicker({ state, dispatch, width, height }: Props) {
  const palette = useReviewPalette()
  const start = Math.max(0, state.repositorySelection - height + 6)

  return (
    <box
      position="absolute"
      top={1}
      left={0}
      width={width}
      height={Math.max(4, height - 3)}
      flexDirection="column"
      backgroundColor={palette.background}
      border
      borderColor={palette.focusedBorder}
    >
      <text height={1} fg={palette.accent}>
        {' '}
        Repositories · Enter switch · Esc close
      </text>
      {state.repositories.length === 0 ? (
        <text fg={palette.muted}> Waiting for this conversation's repositories</text>
      ) : null}
      {state.repositories
        .slice(start, start + Math.max(1, height - 6))
        .map((repository, offset) => (
          <box
            key={repository.root}
            flexDirection="column"
            height={2}
            backgroundColor={
              start + offset === state.repositorySelection ? palette.selected : palette.background
            }
            onMouseDown={() => dispatch({ type: 'repository', root: repository.root })}
          >
            <text fg={repository.error ? palette.status.D : palette.text} wrapMode="none" truncate>
              {` ${start + offset === state.repositorySelection ? '> ' : '  '}${displayPath(repository.label)}  ${repository.files} changed${repository.root === state.review?.review.root ? '  active' : ''}${repository.unread ? '  * activity' : ''}${repository.error ? '  ! unavailable' : ''}`}
            </text>
            <text
              fg={palette.muted}
              wrapMode="none"
              truncate
            >{`   ${displayPath(repository.root)}`}</text>
          </box>
        ))}
    </box>
  )
}
