import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';

export function useElements() {
  const [elementRules, setElementRules] = useState({});
  const [loading, setLoading] = useState(true);

  const loadRules = useCallback(() => {
    setLoading(true);
    chrome.storage.local.get('elementRules', (data) => {
      setElementRules(data.elementRules || {});
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const deleteRule = useCallback((hostname, selector) => {
    chrome.storage.local.get('elementRules', (data) => {
      const rules = data.elementRules || {};
      if (rules[hostname]) {
        delete rules[hostname][selector];
        if (Object.keys(rules[hostname]).length === 0) {
          delete rules[hostname];
        }
        chrome.storage.local.set({ elementRules: rules }, () => {
          setElementRules(rules);
          toast.success(chrome.i18n.getMessage('successRuleDeleted'));
        });
      }
    });
  }, []);

  return {
    elementRules,
    loading,
    deleteRule,
  };
}
