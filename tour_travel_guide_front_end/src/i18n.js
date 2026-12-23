import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locals/en/translation.json";
import ja from "./locals/ja/translation.json";
import mm from "./locals/mm/translation.json";
import bn from "./locals/bn/translation.json"
const savedLanguage = localStorage.getItem("language") || "en";

i18n
    .use(initReactI18next)
    .init({
        resources: {
            en: {
                translation: en
            },
            ja: {
                translation: ja
            },
            mm: {
                translation: mm
            },
            bn: {
                translation: bn
            }
        },

        lng: savedLanguage,
        fallbackLng: "en",

        interpolation: {
            escapeValue: false
        }
    });

export default i18n;