// src/context/DataContext.js
import { createContext, useContext, useState, useEffect } from "react";
import { fetchGoogleSheetsData } from "../utils/googleSheets";

const DataContext = createContext();

export const DataProvider = ({ children }) => {
  const [fortificador, setFortificador] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const sheetId = process.env.NEXT_PUBLIC_SHEET_ID;
        
        const apiKey = process.env.NEXT_PUBLIC_GOOGLE_SHEETS_API_KEY;
        console.log("Sheet ID leído:", sheetId);
        console.log("API Key leído:", apiKey ? "OK (no mostrar valor completo)" : "ERROR: Clave no leída");
        const range = "Fortificadores!A1:E10";
        const data = await fetchGoogleSheetsData(sheetId, range, apiKey);
        setFortificador(data);
      } catch (err) {
        console.error("Error loading Google Sheets data:", err);
      }
    };

    loadData();
  }, []);

  return (
    <DataContext.Provider value={{ fortificador }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => useContext(DataContext);
