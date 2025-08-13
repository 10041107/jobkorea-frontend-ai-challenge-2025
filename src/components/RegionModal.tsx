import PickerModal, { type Triple } from "./PickerModal";
import { useRegions } from "../hooks/useRegions";
import type { RegionTree } from "../data/regions";
import { useFilterStore } from "../store/filterStore";

type Props = {
  open: boolean;
  onClose: () => void;
  onConfirm?: (paths: Triple[]) => void; // 선택 경로 그대로 넘길 수 있게 옵션
  tree?: RegionTree;
};

export default function RegionModal({ open, onClose, onConfirm, tree }: Props) {
  const { tree: dynamicTree } = useRegions();
  const source = tree ?? dynamicTree;

  const { selectedRegionPaths, setRegionPaths } = useFilterStore();

  const data = {
    left: Object.keys(source), // 시·도
    mid: (sido: string | null) => (sido ? Object.keys(source[sido] ?? {}) : []), // 시·구·군
    right: (sido: string | null, sigungu: string | null) =>
      (sido && sigungu ? source[sido]?.[sigungu] ?? [] : []), // 동·읍·면
  };

  return (
    <PickerModal
      open={open}
      onClose={onClose}
      title="근무지역 선택"
      searchPlaceholder="지역명을 검색하세요."
      actionLabel="확인"
      cancelLabel="취소"
      data={data}
      columnTitles={["시·도", "시·구·군", "동·읍·면"]}
      multiSelect
      limit={30}
      allowAllKeys
      initialSelected={selectedRegionPaths}
      onConfirm={(arr) => {
        setRegionPaths(arr);       // 저장(유지/복원)
        onConfirm?.(arr);
        onClose();
      }}
    />
  );
}