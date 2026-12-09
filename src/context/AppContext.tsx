import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  BloodGroup,
  ChatMessage,
  Language,
  Notification,
  Specialization,
  User,
  UserRole,
} from '../types';
import { db } from '../services/db';

export interface ToastItem {
  id: string;
  message: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}

export interface PrefillData {
  bloodGroup?: BloodGroup;
  urgency?: 'normal' | 'urgent';
  assistanceTab?: 'new' | 'donors';
  transportDetails?: string;
  specialization?: Specialization | '';
  area?: string;
}

interface AppContextValue {
  currentUser: User;
  users: User[];
  switchUser: (userId: string) => Promise<void>;
  signInAsRole: (role: UserRole) => Promise<User>;
  refreshUsers: () => Promise<void>;
  language: Language;
  setLanguage: (lang: Language) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  largeText: boolean;
  toggleLargeText: () => void;
  notifications: Notification[];
  unreadCount: number;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  toasts: ToastItem[];
  addToast: (message: string, variant?: ToastItem['variant']) => void;
  dismissToast: (id: string) => void;
  chatMessages: ChatMessage[];
  addChatMessage: (msg: ChatMessage) => void;
  clearChat: () => void;
  isChatOpen: boolean;
  setIsChatOpen: (open: boolean) => void;
  hasUnreadChat: boolean;
  setHasUnreadChat: (unread: boolean) => void;
  prefill: PrefillData;
  setPrefill: (data: PrefillData) => void;
  clearPrefill: () => void;
  sosOpen: boolean;
  sosKind: string;
  openSos: (kind?: string) => void;
  closeSos: () => void;
  resetDemo: () => Promise<void>;
}

const DEFAULT_USER: User = {
  id: 'u_riya',
  name: 'Riya Sharma',
  role: 'patient',
  city: 'Pune',
  area: 'Kondhwa',
  phone: '9823011001',
};

const USER_KEY = 'careconnect_user_id';
const LANG_KEY = 'careconnect_lang';
const THEME_KEY = 'careconnect_theme';
const TEXT_KEY = 'careconnect_large_text';
const CHAT_KEY = 'careconnect_chat_history';

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>([DEFAULT_USER]);
  const [currentUserId, setCurrentUserId] = useState<string>(
    () => localStorage.getItem(USER_KEY) || 'u_riya'
  );
  const [language, setLanguageState] = useState<Language>(
    () => (localStorage.getItem(LANG_KEY) as Language) || 'en'
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(
    () => (localStorage.getItem(THEME_KEY) as 'light' | 'dark') || 'light'
  );
  const [largeText, setLargeText] = useState<boolean>(
    () => localStorage.getItem(TEXT_KEY) === 'true'
  );
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem(CHAT_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [];
  });
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [hasUnreadChat, setHasUnreadChat] = useState(true);
  const [prefill, setPrefillState] = useState<PrefillData>({});
  const [sosOpen, setSosOpen] = useState(false);
  const [sosKind, setSosKind] = useState('Chest pain');

  const seenNotifIds = useRef<Set<string>>(new Set());
  const initialNotifLoad = useRef(true);

  const addToast = useCallback(
    (message: string, variant: ToastItem['variant'] = 'info') => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('text-large', largeText);
    localStorage.setItem(TEXT_KEY, String(largeText));
  }, [largeText]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem(LANG_KEY, lang);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const toggleLargeText = useCallback(() => {
    setLargeText((prev) => !prev);
  }, []);

  const refreshUsers = useCallback(async () => {
    const list = await db.getUsers();
    setUsers(list);
  }, []);

  const refreshNotifications = useCallback(async () => {
    const list = await db.getNotifications(currentUserId);
    setNotifications(list);
    if (!initialNotifLoad.current) {
      list.forEach((n) => {
        if (!n.read && !seenNotifIds.current.has(n.id)) {
          addToast(n.message, n.message.toLowerCase().includes('emergency') ? 'error' : 'info');
        }
      });
    }
    list.forEach((n) => seenNotifIds.current.add(n.id));
    initialNotifLoad.current = false;
  }, [currentUserId, addToast]);

  useEffect(() => {
    refreshUsers();
  }, [refreshUsers]);

  useEffect(() => {
    initialNotifLoad.current = true;
    seenNotifIds.current.clear();
    refreshNotifications();
  }, [currentUserId, refreshNotifications]);

  useEffect(() => {
    const handleUpdate = () => {
      refreshUsers();
      refreshNotifications();
    };
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('careconnect_db_updated', handleUpdate);
    return () => {
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('careconnect_db_updated', handleUpdate);
    };
  }, [refreshUsers, refreshNotifications]);

  const currentUser = users.find((u) => u.id === currentUserId) || users[0] || DEFAULT_USER;

  const switchUser = useCallback(async (userId: string) => {
    setCurrentUserId(userId);
    localStorage.setItem(USER_KEY, userId);
  }, []);

  const signInAsRole = useCallback(
    async (role: UserRole): Promise<User> => {
      const list = await db.getUsers();
      setUsers(list);
      const target = list.find((u) => u.role === role) || list[0];
      setCurrentUserId(target.id);
      localStorage.setItem(USER_KEY, target.id);
      return target;
    },
    []
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      await db.markNotificationRead(id);
      await refreshNotifications();
    },
    [refreshNotifications]
  );

  const markAllNotificationsRead = useCallback(async () => {
    await db.markAllNotificationsRead(currentUserId);
    await refreshNotifications();
  }, [currentUserId, refreshNotifications]);

  const addChatMessage = useCallback((msg: ChatMessage) => {
    setChatMessages((prev) => {
      const next = [...prev, msg];
      localStorage.setItem(CHAT_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearChat = useCallback(() => {
    setChatMessages([]);
    localStorage.removeItem(CHAT_KEY);
  }, []);

  const setPrefill = useCallback((data: PrefillData) => {
    setPrefillState((prev) => ({ ...prev, ...data }));
  }, []);

  const clearPrefill = useCallback(() => {
    setPrefillState({});
  }, []);

  const openSos = useCallback((kind = 'Chest pain') => {
    setSosKind(kind);
    setSosOpen(true);
  }, []);

  const closeSos = useCallback(() => {
    setSosOpen(false);
  }, []);

  const resetDemo = useCallback(async () => {
    await db.resetDemoData();
    setCurrentUserId('u_riya');
    localStorage.setItem(USER_KEY, 'u_riya');
    clearChat();
    await refreshUsers();
    await refreshNotifications();
    addToast('Demo data reset to initial Pune seed state.', 'success');
  }, [clearChat, refreshUsers, refreshNotifications, addToast]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        currentUser,
        users,
        switchUser,
        signInAsRole,
        refreshUsers,
        language,
        setLanguage,
        theme,
        toggleTheme,
        largeText,
        toggleLargeText,
        notifications,
        unreadCount,
        refreshNotifications,
        markNotificationRead,
        markAllNotificationsRead,
        toasts,
        addToast,
        dismissToast,
        chatMessages,
        addChatMessage,
        clearChat,
        isChatOpen,
        setIsChatOpen,
        hasUnreadChat,
        setHasUnreadChat,
        prefill,
        setPrefill,
        clearPrefill,
        sosOpen,
        sosKind,
        openSos,
        closeSos,
        resetDemo,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
