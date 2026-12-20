import { tarotApp } from './apps/tarot/tarot.js';

/**
 * 模組註冊表：之後新增的小工具或小遊戲只要在這裡加入設定即可自動出現在主頁。
 *
 * @typedef {Object} AppEntry
 * @property {string} id - 唯一識別碼（僅用小寫英文、數字、連字號）
 * @property {string} title - 顯示名稱
 * @property {string} subtitle - 簡短說明
 * @property {'tool' | 'game'} category - 分類：小工具或小遊戲
 * @property {string} icon - Emoji 或簡短符號
 * @property {string} [accent] - 卡片圖示底色（CSS color）
 * @property {(container: HTMLElement, ctx: { storage: object }) => (void | (() => void))} mount
 *   掛載函式，可選擇回傳 unmount 清理函式
 */

/** @type {AppEntry[]} */
export const APP_REGISTRY = [tarotApp];
