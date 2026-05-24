import { useState } from 'react';
import { Button } from '@/components/ui/button';

interface CSVImportProps {
  type: 'deposits' | 'members' | 'points';
  onUpload: (file: File) => Promise<any>;
  onSuccess: (results: any) => void;
}

export function CSVImportUploader({ type, onUpload, onSuccess }: CSVImportProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<any>(null);

  const getTypeLabel = () => {
    const labels = {
      deposits: 'Setor Sampah',
      members: 'Member',
      points: 'Poin Adjustment',
    };
    return labels[type];
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`/api/admin/${type}/bulk-import`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const data = await response.json();
      setResults(data);
      onSuccess(data);
    } catch (err: any) {
      setError(err.message || 'Failed to upload file');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
        <input
          type="file"
          accept=".csv"
          onChange={handleFileSelect}
          disabled={loading}
          className="hidden"
          id={`csv-input-${type}`}
        />
        <label htmlFor={`csv-input-${type}`} className="cursor-pointer">
          <div className="text-sm text-muted-foreground">
            <p className="font-semibold text-foreground mb-2">Upload CSV File</p>
            <p>Drag & drop atau klik untuk memilih file</p>
            <p className="text-xs mt-2">Max 50MB, CSV format</p>
          </div>
        </label>
      </div>

      {error && <div className="text-sm text-destructive bg-destructive/10 p-3 rounded">{error}</div>}

      {results && (
        <div className="bg-card border border-border rounded-lg p-4 space-y-3">
          <h4 className="font-semibold">Hasil Validasi</h4>
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div>
              <p className="text-muted-foreground">Berhasil</p>
              <p className="text-lg font-bold text-primary">{results.successful}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Gagal</p>
              <p className="text-lg font-bold text-destructive">{results.failed}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Total</p>
              <p className="text-lg font-bold">{results.total}</p>
            </div>
          </div>

          {results.errors && results.errors.length > 0 && (
            <div className="bg-destructive/10 p-3 rounded text-sm">
              <p className="font-semibold mb-2">Errors:</p>
              <ul className="space-y-1">
                {results.errors.slice(0, 5).map((err: any, idx: number) => (
                  <li key={idx}>
                    Row {err.rowIndex}: {err.errors[0]}
                  </li>
                ))}
              </ul>
              {results.hasMore && <p className="mt-2 text-xs">... dan lebih banyak</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
