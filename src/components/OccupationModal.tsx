import React from "react";
import PickerModal, { type Triple } from "./PickerModal";
import { OCCUPATIONS, type OccupationTree } from "../data/occupations";
import { useFilterStore } from "../store/filterStore";

type Props = {
  open: boolean;
  onClose: () => void;
  onConfirm?: (pairs: Triple[]) => void;
  tree?: OccupationTree;
};

export default function OccupationModal({ open, onClose, onConfirm, tree = OCCUPATIONS }: Props) {
  const { selectedOccus, setOccus } = useFilterStore();

  const data = {
    left: Object.keys(tree),                                // 대분류
    mid: (cate: string | null) => (cate ? tree[cate] : []), // 업직종
    right: () => [],                                        // 사용 안함(2열)
  };

  // 복원: 세부 업직종을 대분류 매핑
  const initialSelected: Triple[] = selectedOccus.map(job => {
    const cate = Object.keys(tree).find(c => tree[c].includes(job)) || undefined;
    return { left: cate, mid: job };
  });

  return (
    <PickerModal
      open={open}
      onClose={onClose}
      title="업직종 선택"
      searchPlaceholder="업직종명을 검색하세요."
      actionLabel="확인"
      cancelLabel="취소"
      data={data}
      columnTitles={["대분류", "업직종"]}
      twoColumn
      multiSelect
      limit={30}
      initialSelected={initialSelected}
      onConfirm={(pairs) => {
        const jobs = Array.from(new Set(pairs.map(p => p.mid!).filter(Boolean)));
        setOccus(jobs);
        onConfirm?.(pairs);
        onClose();
      }}
    />
  );
}