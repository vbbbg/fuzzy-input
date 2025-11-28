import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { DEFAULT_GROUP_ID } from '@/config';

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

  const updateRule = useCallback((hostname, selector, updates) => {
    chrome.storage.local.get('elementRules', (data) => {
      const rules = data.elementRules || {};
      if (!rules[hostname]) rules[hostname] = {};

      const currentRule = rules[hostname][selector];
      let newRule = {};

      if (currentRule && typeof currentRule === 'object') {
        newRule = { ...currentRule };
      } else {
        // Default for new rules
        newRule = { enabled: true, activeGroups: [DEFAULT_GROUP_ID] };
      }

      // Apply updates
      Object.assign(newRule, updates);

      rules[hostname][selector] = newRule;

      chrome.storage.local.set({ elementRules: rules }, () => {
        setElementRules(rules);
        // Optional: toast success
      });
    });
  }, []);

  return {
    elementRules,
    loading,
    deleteRule,
    updateRule,
  };
}
