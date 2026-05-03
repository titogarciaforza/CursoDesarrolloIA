import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Card, Title } from '@tremor/react';
import { commentsApi } from '../../api/comments.api';
import { Comment } from '../../types/comment.types';
import { CommentItem } from './CommentItem';
import { CommentComposer } from './CommentComposer';
import { EmptyState } from '../shared/EmptyState';

interface CommentsSectionProps {
  ticketId: number;
}

export function CommentsSection({ ticketId }: CommentsSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    commentsApi.list(ticketId)
      .then(setComments)
      .catch(() => toast.error('Error al cargar comentarios'))
      .finally(() => setLoading(false));
  }, [ticketId]);

  const handleNew = (comment: Comment) => {
    setComments((prev) => [...prev, comment]);
  };

  return (
    <Card>
      <Title className="text-sm font-medium text-gray-700 mb-4">
        Comentarios ({comments.length})
      </Title>

      {loading ? (
        <div className="flex justify-center py-4">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
        </div>
      ) : comments.length === 0 ? (
        <EmptyState title="Sin comentarios" description="Sé el primero en comentar." />
      ) : (
        <div className="space-y-3 mb-4">
          {comments.map((c) => <CommentItem key={c.id} comment={c} />)}
        </div>
      )}

      <div className="border-t border-gray-100 pt-4 mt-2">
        <CommentComposer ticketId={ticketId} onCreated={handleNew} />
      </div>
    </Card>
  );
}
