/**
 * Find label titles that changed for the same label id.
 * @param {Array<{id: number, title: string}>} previousLabels
 * @param {Array<{id: number, title: string}>} nextLabels
 * @returns {Array<{oldTitle: string, newTitle: string}>}
 */
export const findLabelTitleRenames = (previousLabels = [], nextLabels = []) => {
  const previousTitlesById = new Map(
    previousLabels.map(label => [label.id, label.title])
  );

  return nextLabels.flatMap(label => {
    const oldTitle = previousTitlesById.get(label.id);
    if (!oldTitle || oldTitle === label.title) {
      return [];
    }

    return [{ oldTitle, newTitle: label.title }];
  });
};

/**
 * Replace renamed titles in a list of label titles.
 * Returns the original array when nothing changes.
 * @param {string[]} titles
 * @param {Array<{oldTitle: string, newTitle: string}>} renames
 * @returns {string[]}
 */
export const applyLabelTitleRenames = (titles, renames = []) => {
  if (!Array.isArray(titles) || !titles.length || !renames.length) {
    return titles;
  }

  const titleMap = new Map(
    renames.map(({ oldTitle, newTitle }) => [oldTitle, newTitle])
  );
  let changed = false;
  const nextTitles = titles.map(title => {
    const renamedTitle = titleMap.get(title);
    if (renamedTitle === undefined) {
      return title;
    }
    changed = true;
    return renamedTitle;
  });

  return changed ? nextTitles : titles;
};
