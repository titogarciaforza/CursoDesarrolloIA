import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@tremor/react';
import { Mention, MentionsInput } from 'react-mentions';
import { commentsApi } from '../../api/comments.api';
import { Comment } from '../../types/comment.types';
import { usersApi } from '../../api/users.api';

interface CommentComposerProps {
  ticketId: number;
  onCreated: (comment: Comment) => void;
}

export function CommentComposer({ ticketId, onCreated }: CommentComposerProps) {
  const [content, setContent]     = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchUsers = async (query: string, callback: (users: { id: string; display: string }[]) => void) => {
    try {
      const users = await usersApi.list(true);
      const filtered = users
        .filter((u) => u.name.toLowerCase().includes(query.toLowerCase()))
        .map((u) => ({ id: u.id.toString(), display: u.name }));
      callback(filtered);
    } catch {
      callback([]);
    }
  };

  const handleSubmit = async () => {
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      const comment = await commentsApi.create(ticketId, { content });
      onCreated(comment);
      setContent('');
      toast.success('Comentario publicado');
    } catch {
      toast.error('Error al publicar comentario');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-2">
      <MentionsInput
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Escribe un comentario... usa @ para mencionar"
        className="mentions-input"
        style={{
          control: {
            backgroundColor: '#fff',
            fontSize: 14,
            border: '1px solid #e5e7eb',
            borderRadius: 8,
            minHeight: 80,
            padding: '8px 12px',
          },
          input: { outline: 'none' },
          suggestions: {
            list: {
              backgroundColor: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: 6,
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
            },
            item: {
              padding: '6px 12px',
              fontSize: 13,
              '&focused': { backgroundColor: '#eff6ff' },
            },
          },
        }}
      >
        <Mention
          trigger="@"
          data={fetchUsers}
          displayTransform={(_, display) => `@${display}`}
          markup="@[__display__](__id__)"
        />
      </MentionsInput>
      <div className="flex justify-end">
        <Button
          size="xs"
          disabled={!content.trim() || submitting}
          loading={submitting}
          onClick={handleSubmit}
        >
          Comentar
        </Button>
      </div>
    </div>
  );
}
