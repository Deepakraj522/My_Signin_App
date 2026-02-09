'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { UIRenderer } from '@/components/blocks/UIRenderer';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface UIDocumentType {
  page: { title?: string; theme?: string; background?: string };
  blocks: Array<{ id: string; type: string; [key: string]: unknown }>;
}

export default function SharePage() {
  const params = useParams();
  const token = params.token as string;
  const [uiDocument, setUiDocument] = useState<UIDocumentType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;

    fetch(`${API_URL}/api/share/${token}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.ui) {
          setUiDocument(data.ui);
          if (data.ui.page?.title) {
            document.title = data.ui.page.title;
          }
        } else {
          setError(data.error || 'UI not found');
        }
      })
      .catch(() => setError('Failed to load shared UI'))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="share-page-loading">
        <p>Loading...</p>
      </div>
    );
  }

  if (error || !uiDocument) {
    return (
      <div className="share-page-error">
        <h2>Page not found</h2>
        <p>{error || 'This shared page does not exist.'}</p>
      </div>
    );
  }

  return (
    <div className="share-page">
      <div className="share-page-content">
        <UIRenderer document={uiDocument} />
      </div>
      <div className="share-page-footer">
        <span>Built with <a href="/">ChampAI</a></span>
      </div>
    </div>
  );
}
