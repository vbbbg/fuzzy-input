import React from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Toaster } from '@/components/ui/sonner';

import { usePopupData } from './hooks/use_popup_data';
import { useImportExport } from './hooks/use_import_export';

import { Header } from './components/header';
import { SnippetInput } from './components/snippet_input';
import { SnippetList } from './components/snippet_list';
import { Footer } from './components/footer';

import { sendEvent } from '../utils/analytics';

function Popup() {
  const {
    groups,
    setGroups,
    selectedGroupId,
    updateSelectedGroup,
    isEnabled,
    currentHost,
    activeGroups,
    canEnableMore,
    addSnippet,
    deleteSnippet,
    toggleSite,
    shouldScrollRef,
  } = usePopupData();

  const { handleExport, handleImport } = useImportExport(setGroups);

  React.useEffect(() => {
    sendEvent('page_view', { page_title: 'popup' });
  }, []);

  const handleToggleSite = (checked) => {
    sendEvent('toggle_site', { enabled: checked, host: currentHost });
    toggleSite(checked);
  };

  return (
    <div className="w-full h-full flex flex-col">
      <Card className="border-0 shadow-none p-3 h-full flex flex-col">
        <CardHeader className="pb-2 px-0 pt-0 flex-none">
          <Header onExport={handleExport} onImport={handleImport} />
        </CardHeader>

        <CardContent className="px-0 pt-0 flex-1 flex flex-col min-h-0 space-y-4">
          <SnippetInput
            groups={groups}
            selectedGroupId={selectedGroupId}
            onGroupChange={updateSelectedGroup}
            onAddSnippet={addSnippet}
          />

          <SnippetList
            groups={groups}
            isEnabled={isEnabled}
            activeGroups={activeGroups}
            onDeleteSnippet={deleteSnippet}
            shouldScrollRef={shouldScrollRef}
          />

          <Footer
            isEnabled={isEnabled}
            currentHost={currentHost}
            canEnableMore={canEnableMore}
            onToggle={handleToggleSite}
          />
        </CardContent>
        <Toaster position="top-right" theme="dark" richColors />
      </Card>
    </div>
  );
}

export default Popup;
