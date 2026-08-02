import { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { doc, setDoc, onSnapshot } from 'firebase/firestore';

export function triggerRefresh() {
  window.dispatchEvent(new CustomEvent('motofix_refresh'));
}

export function useLocalStorage(key, initialValue) {
  const readLocalFallback = () => {
    try {
      const item = typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      return initialValue;
    }
  };

  const [storedValue, setStoredValue] = useState(readLocalFallback);
  const [isLoaded, setIsLoaded] = useState(false);
  const isMounted = useRef(true);

  // Setup Firestore listener
  useEffect(() => {
    isMounted.current = true;
    const docRef = doc(db, 'appData', key);

    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.value !== undefined && isMounted.current) {
          setStoredValue(data.value);
          // Sync to local storage as backup
          if (typeof window !== 'undefined') {
            window.localStorage.setItem(key, JSON.stringify(data.value));
          }
        }
      } else {
        // Doc doesn't exist yet, initialize it if we have a local fallback or initialValue
        const initial = readLocalFallback();
        setDoc(docRef, { value: initial }, { merge: true }).catch(console.error);
        if (isMounted.current) {
          setStoredValue(initial);
        }
      }
      if (isMounted.current) setIsLoaded(true);
    }, (error) => {
      console.error("Firestore error for key", key, error);
      // Fallback to local storage if offline or error
      if (isMounted.current) setIsLoaded(true);
    });

    return () => {
      isMounted.current = false;
      unsubscribe();
    };
  }, [key]);

  const setValue = async (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      // Update local state instantly for fast UI response
      setStoredValue(valueToStore);
      
      // Save locally as a backup
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }

      // Save to Firestore
      const docRef = doc(db, 'appData', key);
      await setDoc(docRef, { value: valueToStore }, { merge: true });
    } catch (error) {
      console.error("Error writing to Firestore:", error);
    }
  };

  return [storedValue, setValue, isLoaded];
}
