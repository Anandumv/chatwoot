import axios from 'axios';
import { actions } from '../../labels';
import * as types from '../../../mutation-types';
import labelsList from './fixtures';
import LabelsAPI from '../../../../api/labels';

const commit = vi.fn();
const dispatch = vi.fn();
global.axios = axios;
vi.mock('axios');

describe('#actions', () => {
  beforeEach(() => {
    commit.mockClear();
    dispatch.mockClear();
  });

  describe('#get', () => {
    it('sends correct actions if API is success', async () => {
      const mockedGet = vi.fn(url => {
        if (url === '/api/v1/labels') {
          return Promise.resolve({ data: { payload: labelsList } });
        }
        if (url === '/api/v1/accounts//cache_keys') {
          return Promise.resolve({ data: { cache_keys: { labels: 0 } } });
        }
        return Promise.reject(new Error('Unexpected request: ' + url));
      });

      axios.get = mockedGet;

      await expect(
        actions.get({ commit, dispatch, state: { records: [] } })
      ).resolves.toBe(true);
      expect(commit.mock.calls).toEqual([
        [types.default.SET_LABEL_UI_FLAG, { isFetching: true }],
        [types.default.SET_LABELS, labelsList],
        [types.default.SET_LABEL_UI_FLAG, { isFetching: false }],
      ]);
      expect(dispatch).not.toHaveBeenCalled();
    });
    it('sends correct actions if API is error', async () => {
      axios.get.mockRejectedValue({ message: 'Incorrect header' });
      await expect(
        actions.get({ commit, dispatch, state: { records: [] } })
      ).resolves.toBe(false);
      expect(commit.mock.calls).toEqual([
        [types.default.SET_LABEL_UI_FLAG, { isFetching: true }],
        [types.default.SET_LABEL_UI_FLAG, { isFetching: false }],
      ]);
    });

    it('rewrites loaded conversation labels when a catalog title changes', async () => {
      const previousLabels = [
        { ...labelsList[0], title: 'testeedicao' },
        labelsList[1],
      ];
      const nextLabels = [
        { ...labelsList[0], title: 'teste-edicao' },
        labelsList[1],
      ];
      axios.get = vi.fn(url => {
        if (url === '/api/v1/labels') {
          return Promise.resolve({ data: { payload: nextLabels } });
        }
        if (url === '/api/v1/accounts//cache_keys') {
          return Promise.resolve({ data: { cache_keys: { labels: 0 } } });
        }
        return Promise.reject(new Error('Unexpected request: ' + url));
      });

      await actions.get({
        commit,
        dispatch,
        state: { records: previousLabels },
      });

      const renames = [{ oldTitle: 'testeedicao', newTitle: 'teste-edicao' }];
      expect(dispatch).toHaveBeenCalledWith(
        'conversationLabels/replaceLabelTitles',
        renames,
        { root: true }
      );
      expect(dispatch).toHaveBeenCalledWith(
        'replaceConversationListLabelTitles',
        renames,
        { root: true }
      );
      expect(dispatch).toHaveBeenCalledWith(
        'contactLabels/replaceLabelTitles',
        renames,
        { root: true }
      );
    });
  });

  describe('#create', () => {
    it('sends correct actions if API is success', async () => {
      axios.post.mockResolvedValue({ data: labelsList[0] });
      await actions.create({ commit }, labelsList[0]);
      expect(commit.mock.calls).toEqual([
        [types.default.SET_LABEL_UI_FLAG, { isCreating: true }],
        [types.default.ADD_LABEL, labelsList[0]],
        [types.default.SET_LABEL_UI_FLAG, { isCreating: false }],
      ]);
    });
    it('sends correct actions if API is error', async () => {
      axios.post.mockRejectedValue({ message: 'Incorrect header' });
      await expect(actions.create({ commit })).rejects.toThrow(Error);
      expect(commit.mock.calls).toEqual([
        [types.default.SET_LABEL_UI_FLAG, { isCreating: true }],
        [types.default.SET_LABEL_UI_FLAG, { isCreating: false }],
      ]);
    });
  });

  describe('#update', () => {
    it('sends correct actions if API is success', async () => {
      axios.patch.mockResolvedValue({ data: labelsList[0] });
      await actions.update(
        { commit, dispatch, state: { records: labelsList } },
        labelsList[0]
      );
      expect(commit.mock.calls).toEqual([
        [types.default.SET_LABEL_UI_FLAG, { isUpdating: true }],
        [types.default.EDIT_LABEL, labelsList[0]],
        [types.default.SET_LABEL_UI_FLAG, { isUpdating: false }],
      ]);
      expect(dispatch).not.toHaveBeenCalled();
    });
    it('sends correct actions if API is error', async () => {
      axios.patch.mockRejectedValue({ message: 'Incorrect header' });
      await expect(
        actions.update(
          { commit, dispatch, state: { records: labelsList } },
          labelsList[0]
        )
      ).rejects.toThrow(Error);
      expect(commit.mock.calls).toEqual([
        [types.default.SET_LABEL_UI_FLAG, { isUpdating: true }],
        [types.default.SET_LABEL_UI_FLAG, { isUpdating: false }],
      ]);
    });

    it('rewrites loaded conversation labels after a rename', async () => {
      const previousLabel = { ...labelsList[0], title: 'testeedicao' };
      const updatedLabel = { ...labelsList[0], title: 'teste-edicao' };
      axios.patch.mockResolvedValue({ data: updatedLabel });

      await actions.update(
        {
          commit,
          dispatch,
          state: { records: [previousLabel, labelsList[1]] },
        },
        { id: previousLabel.id, title: 'teste-edicao' }
      );

      const renames = [{ oldTitle: 'testeedicao', newTitle: 'teste-edicao' }];
      expect(dispatch).toHaveBeenCalledWith(
        'conversationLabels/replaceLabelTitles',
        renames,
        { root: true }
      );
      expect(dispatch).toHaveBeenCalledWith(
        'replaceConversationListLabelTitles',
        renames,
        { root: true }
      );
      expect(dispatch).toHaveBeenCalledWith(
        'contactLabels/replaceLabelTitles',
        renames,
        { root: true }
      );
    });
  });

  describe('#delete', () => {
    it('sends correct actions if API is success', async () => {
      axios.delete.mockResolvedValue({ data: labelsList[0] });
      await actions.delete({ commit }, labelsList[0].id);
      expect(commit.mock.calls).toEqual([
        [types.default.SET_LABEL_UI_FLAG, { isDeleting: true }],
        [types.default.DELETE_LABEL, labelsList[0].id],
        [types.default.SET_LABEL_UI_FLAG, { isDeleting: false }],
      ]);
    });
    it('sends correct actions if API is error', async () => {
      axios.delete.mockRejectedValue({ message: 'Incorrect header' });
      await expect(
        actions.delete({ commit }, labelsList[0].id)
      ).rejects.toThrow(Error);
      expect(commit.mock.calls).toEqual([
        [types.default.SET_LABEL_UI_FLAG, { isDeleting: true }],
        [types.default.SET_LABEL_UI_FLAG, { isDeleting: false }],
      ]);
    });
  });

  describe('#revalidate', () => {
    it('rewrites loaded conversation labels when the cache refresh renames a label', async () => {
      const previousLabels = [
        { ...labelsList[0], title: 'testeedicao' },
        labelsList[1],
      ];
      const nextLabels = [
        { ...labelsList[0], title: 'teste-edicao' },
        labelsList[1],
      ];
      vi.spyOn(LabelsAPI, 'validateCacheKey').mockResolvedValue(false);
      vi.spyOn(LabelsAPI, 'refetchAndCommit').mockResolvedValue({
        data: { payload: nextLabels },
      });

      await actions.revalidate(
        { commit, dispatch, state: { records: previousLabels } },
        { newKey: 'labels-2' }
      );

      expect(commit).toHaveBeenCalledWith(types.default.SET_LABELS, nextLabels);
      const renames = [{ oldTitle: 'testeedicao', newTitle: 'teste-edicao' }];
      expect(dispatch).toHaveBeenCalledWith(
        'conversationLabels/replaceLabelTitles',
        renames,
        { root: true }
      );
      expect(dispatch).toHaveBeenCalledWith(
        'replaceConversationListLabelTitles',
        renames,
        { root: true }
      );
      expect(dispatch).toHaveBeenCalledWith(
        'contactLabels/replaceLabelTitles',
        renames,
        { root: true }
      );
    });
  });
});
