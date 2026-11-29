---
name: Orca 하위 Run 우편함으로 간 허브 회신 미처리
description: 워크트리 PM이 하위 Run 우편함 알림을 따라가 허브 dispatch 회신이 [unhandled]로 남는다 — idea orca-ack-안내-불일치와-우편함-비보존의 실측
type: issue
created: 2026-11-29
updated: 2026-11-29
---

허브 관측(2026-11-29, Orca 출력, 저장소 밖): dispatch reply가 inbox [unhandled], PM idle. PM 알림이 하위 Run(P001 실측용) check를 가리킴. PM 핸들로 '우편함 확인'을 보내자 읽음. 터미널 status의 reply는 하위 Run 우편함으로 알림 없이, dispatch question의 reply는 매번 알림 필요. 같은 질문 두 번째 reply는 answer_conflict 거부. 대응: 회신 뒤 PM이 idle이면 PM 핸들로 우편함 확인 알림 1회.
