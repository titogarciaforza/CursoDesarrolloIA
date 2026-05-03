import { useState } from 'react';
import { Textarea } from '@tremor/react';
import { TabGroup, TabList, Tab, TabPanels, TabPanel } from '@tremor/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CharCounter } from './CharCounter';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
  placeholder?: string;
  rows?: number;
  error?: string;
}

export function MarkdownEditor({
  value,
  onChange,
  maxLength = 5000,
  placeholder = 'Escribe en Markdown...',
  rows = 8,
  error,
}: MarkdownEditorProps) {
  const [tab, setTab] = useState(0);

  return (
    <div className="space-y-1">
      <TabGroup index={tab} onIndexChange={setTab}>
        <TabList variant="solid" className="mb-2">
          <Tab>Editar</Tab>
          <Tab>Vista previa</Tab>
        </TabList>
        <TabPanels>
          <TabPanel>
            <Textarea
              value={value}
              onValueChange={onChange}
              placeholder={placeholder}
              rows={rows}
              maxLength={maxLength}
              error={!!error}
              errorMessage={error}
            />
            <div className="flex justify-end mt-1">
              <CharCounter current={value.length} max={maxLength} />
            </div>
          </TabPanel>
          <TabPanel>
            <div className="min-h-[160px] border border-gray-200 rounded-lg p-3 prose prose-sm max-w-none bg-gray-50">
              {value ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{value}</ReactMarkdown>
              ) : (
                <span className="text-gray-400 text-sm">Sin contenido aún.</span>
              )}
            </div>
          </TabPanel>
        </TabPanels>
      </TabGroup>
    </div>
  );
}
