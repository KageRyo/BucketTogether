# Filtering and sorting goals

The status filter (「完成狀態」) and the category filter (「目標分類」) work together, and 「未分類」 is one of the categories. 「清除篩選與排序」 returns to all statuses, all categories and the default order. These choices only affect the page you are looking at. They change no data and are lost when you reload.

| Order | Rule |
| --- | --- |
| Default | Stored `order`, lowest first |
| Due date | Earliest first; goals without a date come last |
| Priority | High, medium, low, then none |
| Last update | Newest `updatedAt` first; goals without a valid time come last |

Ties are settled by `order` and then by goal ID, so the browser's language does not change the result. If another member deletes the category you are filtering by, the filter goes back to all categories and tells you. Your status filter and order stay.

「顯示 N / 共 M 個項目」 gives the number of matches and the size of the list. The progress at the top always counts the whole list. Filters are applied again after every change and every 15-second refresh, so a goal you tick off disappears from the unfinished view.

Filtering does not close the editor or discard unsaved text. If the goal you are editing no longer matches, the page says so, and you can still save or cancel. Conflicts and deletions by other members are handled as usual. Exports always contain the whole saved list.
