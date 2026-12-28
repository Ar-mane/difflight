import type { Comment, Reaction } from '../hosts/types';

/** What the user just clicked, before the site shows it. */
export interface ExpectedReaction extends Pick<Reaction, 'name' | 'emoji' | 'isMine'> {
  commentId: string;
}

export const hasMyReaction = ({ reactions }: Comment, name: string) =>
  reactions.some((reaction) => reaction.name === name && reaction.isMine);

export function applyReaction(comment: Comment, expected: ExpectedReaction): Comment {
  const { commentId, name, emoji, isMine } = expected;
  if (comment.id !== commentId || hasMyReaction(comment, name) === isMine) {
    return comment;
  }
  const current = comment.reactions.find((reaction) => reaction.name === name);
  const others = current?.people.filter((person) => person !== 'You') ?? [];
  const changed = { name, emoji, isMine, people: isMine ? [...others, 'You'] : others };
  const reactions = current
    ? comment.reactions.map((reaction) => (reaction === current ? changed : reaction))
    : [...comment.reactions, changed];
  return { ...comment, reactions: reactions.filter(({ people }) => people.length > 0) };
}
