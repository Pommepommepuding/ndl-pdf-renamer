// Background service worker for NDL Renamer

let latestMetadata = { filename: "" };

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "update_metadata") {
        if (message.metadata && message.metadata.filename) {
            latestMetadata = message.metadata;
            console.log("Updated metadata cache:", latestMetadata);
        }
    } else if (message.action === "get_latest_metadata") {
        sendResponse(latestMetadata);
    }
    return true; // Keep channel open for async response
});
