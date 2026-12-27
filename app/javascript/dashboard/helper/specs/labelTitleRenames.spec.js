import {
  applyLabelTitleRenames,
  findLabelTitleRenames,
} from '../labelTitleRenames';

describe('labelTitleRenames', () => {
  describe('#findLabelTitleRenames', () => {
    it('returns renames when the same label id has a new title', () => {
      expect(
        findLabelTitleRenames(
          [{ id: 1, title: 'testeedicao' }],
          [{ id: 1, title: 'teste-edicao' }]
        )
      ).toEqual([{ oldTitle: 'testeedicao', newTitle: 'teste-edicao' }]);
    });

    it('ignores unchanged titles and unknown ids', () => {
      expect(
        findLabelTitleRenames(
          [
            { id: 1, title: 'support' },
            { id: 2, title: 'billing' },
          ],
          [
            { id: 1, title: 'support' },
            { id: 3, title: 'new-label' },
          ]
        )
      ).toEqual([]);
    });
  });

  describe('#applyLabelTitleRenames', () => {
    it('rewrites matching titles and preserves order', () => {
      expect(
        applyLabelTitleRenames(
          ['support', 'testeedicao', 'billing'],
          [{ oldTitle: 'testeedicao', newTitle: 'teste-edicao' }]
        )
      ).toEqual(['support', 'teste-edicao', 'billing']);
    });

    it('returns the original array when nothing matches', () => {
      const titles = ['support', 'billing'];
      expect(
        applyLabelTitleRenames(titles, [
          { oldTitle: 'testeedicao', newTitle: 'teste-edicao' },
        ])
      ).toBe(titles);
    });

    it('leaves non-array label values unchanged', () => {
      expect(
        applyLabelTitleRenames(null, [
          { oldTitle: 'testeedicao', newTitle: 'teste-edicao' },
        ])
      ).toBeNull();
    });
  });
});
