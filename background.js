// background.js - Service Worker

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_BOOKMARKS') {
    chrome.bookmarks.getChildren(message.folderId)
      .then(children => sendResponse({ success: true, data: children }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; // 非同期レスポンスのために必要
  }
});
