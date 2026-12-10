/* Bot lab: set up a heads-up spot and see what the bot does there.
 *
 * One flow, top to bottom: the bot's seat, its two cards (a tap picker:
 * rank, then suit), the board only when play reaches it, then the next
 * move as big buttons. The answer is one plain sentence with one set of
 * bars; everything technical sits behind "Details", closed by default.
 *
 * Unlocked per device by a Bot lab code: the toolbar button is always on
 * screen, and when locked it opens a small inline code prompt; a good code
 * opens the lab straight away. The server checks the code on every
 * question and rate-limits (backend/plo/botlab.py): nothing here is trusted.
 *
 * Stateless on the server: the page keeps the spot (seat, cards, board,
 * actions) and sends all of it with every question, one at a time.
 *
 * English and Vietnamese: every string the lab shows is in I18N below (the
 * test test_botlab_ui.py checks both languages carry every key). Server
 * refusals come back with a code the page words itself.
 *
 * The pure helpers at the top run in node too (module.exports), so the
 * tests can check the request, the legal moves and the sentences without a
 * browser. */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ */
  /* words                                                               */
  /* ------------------------------------------------------------------ */
  const I18N = {
    en: {
      title: "Bot lab",
      sub: "Heads-up",
      close: "Close the Bot lab",
      lang_group: "Language",
      // unlock
      lock_title: "Enter your Bot lab code",
      lock_what: "See what our heads-up bot plays in any spot.",
      lock_code: "Bot lab code",
      lock_go: "Unlock",
      lock_close: "Close",
      lock_checking: "Checking...",
      lock_empty: "Type the code you were given.",
      lock_unknown: "That code was not recognised. Check for a typo and try again.",
      lock_notlab: "That code is not a Bot lab code.",
      lock_many: "Too many tries. Wait a few minutes and try again.",
      lock_off: "That code has been switched off.",
      lock_expired: "That code has expired.",
      lock_used: "That code has already been used.",
      lock_net: "Could not reach the server. Try again.",
      lock_again: "Your Bot lab code is needed again on this device.",
      unlocked_toast: "Bot lab unlocked.",
      // seat
      seat_h: "Bot's seat",
      seat_sb: "Bot is SB (button)",
      seat_bb: "Bot is BB",
      // cards
      cards_h: "Bot's cards",
      board_h: "Board",
      slot_hole: "Bot's card {n}",
      slot_board: "Board card {n}",
      slot_empty: "empty",
      pick_for_hole: "Pick the bot's card {n}",
      pick_flop: "Pick the flop: card {n} of 3",
      pick_turn: "Pick the turn card",
      pick_river: "Pick the river card",
      pick_rank: "Rank",
      pick_suit: "Suit",
      pick_rank_first: "pick a rank first",
      pick_used: "already used",
      pick_selected: "{card}, selected.",
      pick_done: "Close",
      pick_remove: "Remove this card",
      pick_type: "Or type cards",
      pick_type_go: "Use",
      bad_two: "Give exactly two cards, like AhKd.",
      bad_board: "Give up to five board cards, like Ks7d2c.",
      bad_card: "\"{tok}\" is not a card. Use a rank and a suit, like Ah or Td.",
      bad_dup: "{card} is used twice.",
      // ranks and suits, for screen readers and the picker
      r_A: "Ace", r_K: "King", r_Q: "Queen", r_J: "Jack", r_T: "Ten", r_9: "Nine",
      r_8: "Eight", r_7: "Seven", r_6: "Six", r_5: "Five", r_4: "Four", r_3: "Three", r_2: "Two",
      s_s: "spades", s_h: "hearts", s_d: "diamonds", s_c: "clubs",
      card_name: "{rank} of {suit}",
      // the hand so far
      hist_h: "Hand so far",
      hist_start: "Start",
      hist_back: "Go back to: {what}",
      hist_back_start: "Go back to the start of the hand",
      hist_now: "{what} (now)",
      who_bot: "Bot",
      who_opp: "Opponent",
      // streets
      st_preflop: "Preflop", st_flop: "Flop", st_turn: "Turn", st_river: "River",
      // moves, third person ("the bot checks", "Opponent calls 2bb")
      v_fold: "folds",
      v_check: "checks",
      v_call: "calls {x}bb",
      v_call0: "calls",
      v_limp: "limps (calls 0.5bb)",
      v_limp_short: "limps",
      v_bet: "bets {x}bb",
      v_raise: "raises to {x}bb",
      v_allin: "goes all-in ({x}bb)",
      v_allin0: "goes all-in",
      v_bet_frac: "bets {f}",
      frac_pot: "pot",
      frac_x_pot: "{x}x pot",
      frac_pct_pot: "{x}% of pot",
      // the answer
      ans_mix: "The bot {parts}.",
      ans_pure: "The bot {part}.",
      ans_and: "and",
      ans_pct: "{part} {p}%",
      ans_hint: "Pick a move to play it and see what happens next.",
      ans_hint1: "Pick it to see what happens next.",
      ans_row: "{what}, {p}%. Play this move.",
      tag_solved: "Solved spot",
      tag_solved_raked: "Solved spot, raked",
      tag_trained: "Trained bot, still learning",
      tag_live: "Solved for this hand",
      det_live: "Solved for this exact hand just now: {iters} iterations in {ms} ms, within {expl}% of the pot of perfect play.",
      need_cards: "Pick the bot's two cards to see what it does.",
      need_flop: "Pick the flop: 3 cards.",
      need_turn: "Pick the turn card.",
      need_river: "Pick the river card.",
      opp_h: "What does the opponent ({seat}) do?",
      m_fold: "Fold",
      m_check: "Check",
      m_call: "Call {x}bb",
      m_bet_h: "Bet",
      m_raise_h: "Raise to",
      m_allin: "All-in",
      m_x: "{x}x",
      m_third: "1/3 pot",
      m_half: "1/2 pot",
      m_pot: "pot",
      m_other: "Other size (bb)",
      m_other_go_bet: "Bet",
      m_other_go_raise: "Raise",
      m_range: "Enter a size from {lo}bb to {hi}bb.",
      over_fold: "The hand is over: {seat} folded, so {win} wins the pot.",
      over_show: "The hand is over: it goes to showdown.",
      over_allin: "The hand is over: both players are all-in.",
      again: "Start again",
      thinking: "Thinking...",
      retrying: "The bot is busy for a moment. Trying again...",
      retry: "Try again",
      retry_in: "Try again in {s}s",
      back_one: "Go back one move",
      // refusals (codes from the server, plus the page's own)
      err_bad_request: "Something went wrong with this spot. Start the hand again.",
      err_bad_seat: "Choose the bot's seat first.",
      err_bad_cards: "The cards could not be read. Pick them again.",
      err_no_cards: "Pick the bot's two cards first.",
      err_too_many_actions: "That is too many moves for one hand. Go back a few moves.",
      err_bad_action: "One of the moves could not be read. Go back a move and try again.",
      err_slow: "Slow down a little: try again in {wait} seconds.",
      err_busy: "The Bot lab is busy right now. Try again in a minute.",
      err_inflight: "The bot is answering another question. Trying again...",
      err_not_installed: "The bot is not available right now. Try again later.",
      err_starting: "The bot is starting up. Trying again...",
      err_timeout: "The bot took too long to answer. Trying again...",
      err_no_answer: "The bot gave no answer. Trying again...",
      err_rule: "That move is not allowed here.",
      err_http: "The Bot lab could not answer ({n}). Try again.",
      err_net: "Could not reach the server. Try again.",
      // details
      det_h: "Details",
      det_spot: "{street}: pot {pot}bb. Chips left: SB {sb}bb, BB {bb}bb.",
      det_solved: "This spot is solved ({line}), so the bot plays the solver's strategy here.",
      line_SRP: "single-raised pot",
      line_3BP: "3-bet pot",
      line_4BP: "4-bet pot",
      det_trained: "Not a solved spot, so this comes from the trained bot, which is still learning. Reason: {why}.",
      det_trained_plain: "This comes from the trained bot, which is still learning.",
      det_all: "Every move, with its share",
      det_bp: "The trained bot's own mix, for comparison",
      det_bp_unknown: "The trained bot has never met this spot; it would check or call.",
      det_draw: "In one hand played now, the bot {what}.",
      det_note: "The bot is trained with 100bb stacks. It never sees the opponent's cards. Answers from the trained bot change as it keeps learning.",
      det_trans_h: "How the bot read earlier bets it never trained on",
      det_trans: "Move {n}: {seat} {real} ({frac}x pot), read as {as}.",
      det_frame: "Solve board {board}, node {node}.",
      det_rule: "The server said: {msg}",
      // who is using the lab (the owner only)
      use_h: "Who is using the lab",
      use_load: "Reading the last {days} days...",
      use_none: "Nobody has asked the bot anything in the last {days} days.",
      use_total: "{n} questions in the last {days} days.",
      use_row: "{code}{note}: {n} questions, {dev} device(s), {ip} address(es), busiest minute {peak}, usually {gap}s apart, last {ago}.",
      use_off: " (switched off)",
      use_v_person: "Looks like a person.",
      use_v_machine: "Looks like a machine.",
      use_v_resale: "Looks shared or resold.",
      use_v_quiet: "Quiet.",
      use_s_speed: "asks faster than anyone can type",
      use_s_sweep: "a new hand almost every question, hundreds of them: a sweep",
      use_s_devices: "one code on many devices",
      use_s_places: "the same device asking from two places at once",
      use_s_clock: "asking round the clock",
      use_err: "Could not read the usage ({n}).",
      use_ago_m: "{n} min ago",
      use_ago_h: "{n} h ago",
      use_ago_d: "{n} d ago",
      // the typed line
      line_h: "Type here",
      line_go: "Go",
      line_help: "Keys: R new hand (same seat, u undoes it), H then the hero's cards and Enter, E then the effective stack and Enter. Cards like AhKd; mid-hand, R then the cards starts the next hand. Moves: f fold, c check/call, a all-in, a number is a bet or raise to that many bb. u back one move, n next hand (seats swap).",
      desk_h: "Keys from your poker client",
      desk_what: "Playing in a poker client on this PC? A small AutoHotkey script forwards the lab's keys from the client's window: press f, c, a size or the cards with the client in front and the browser comes forward with the key already in the box. No click.",
      desk_get: "Download botlab-keys.ahk",
      desk_how: "Needs AutoHotkey v2 (from autohotkey.com, no cost). Run the script, click your poker client and press Ctrl+Alt+P once. ScrollLock pauses it, Ctrl+Alt+T keeps this window on top.",
      next_hand: "Next hand",
      p_cards: "Bot's cards? Bot is {seat}, {eff}bb effective. Type 1 for BB or 2 for SB to change the seat.",
      p_bot: "Enter: the bot {what}. Or type what it really did.",
      p_opp_facing: "Opponent ({seat})? f fold, c call {x}bb, a number from {lo} to {hi} to raise, a all-in.",
      p_opp_free: "Opponent ({seat})? c check, a number from {lo} to {hi} to bet, a all-in.",
      p_opp_plain: "Opponent ({seat})? f fold, c check/call, or a size in bb.",
      p_flop: "Flop? Three cards, like Ks7h2c.",
      p_turn: "Turn card?",
      p_river: "River card?",
      p_over: "Enter: next hand. The bot moves to {seat}. R: new hand, same seat.",
      play_draw: "Play the bot's draw: {what}",
      line_bad: "\"{tok}\" was not understood.",
      line_nosize: "\"{tok}\" needs a size, like 7 or 2.5.",
      line_seat_late: "Set the seat before any move, or type n for a new hand.",
      line_many: "That is more than seven cards.",
      line_over: "The hand is over: type n for the next hand.",
      // the keypad and auto-play
      tg_pad: "Keypad",
      tg_auto: "Auto-play the bot",
      tg_kb: "Keyboard",
      p_played: "The bot {what}.",
      p_opp_short: "Opponent ({seat})?",
      played_h: "The bot {what}. If you played something else at the table, tap it here.",
      key_ok: "OK",
      key_del: "Delete",
      key_seat: "Bot is {seat}. Tap to swap",
      // stacks carried from hand to hand
      stacks_h: "Effective stack (bb)",
      stacks_reset: "Reset to 100",
      stacks_bad: "The stack is a number from 2 to 1000.",
      tag_approx: "{n}bb strategy at {x}bb",
      // the action banner: what to do at the table, as big as it goes
      act_h: "The bot's move",
      p_hero: "Hero's cards (the bot's), then Enter. Like AsKs, or AsKs sb to set the seat too.",
      p_stack: "Effective stack in bb, then Enter. Now {x}bb.",
      line_hero_bad: "Hero's cards are two cards, like AsKs (a seat may follow: sb or bb).",
      line_newhand: "Enter: new hand with {cards}. Escape: clear.",
      act_fold: "Fold", act_check: "Check", act_call: "Call", act_bet: "Bet", act_raise: "Raise to", act_allin: "All-in",
      act_limp: "Call",
      act_label: "The bot's move: {what}",
      act_enter: "Enter plays it",
      act_then: "Next: {what}",
      act_over: "Hand over",
      act_over_hint: "Enter: next hand (seats swap). R: new hand, same seat.",
      act_wait_cards: "Hero's cards?",
      act_wait_hero: "Type the hero's cards, then Enter",
      act_wait_stack: "Type the effective stack, then Enter",
      act_wait_opp: "Opponent ({seat}) to act",
      act_wait_flop: "Flop?", act_wait_turn: "Turn?", act_wait_river: "River?",
      act_mix: "Mixed spot: {parts}",
      act_pot: "Pot {x}bb",
      act_eff: "{x}bb eff.",
    },
    vi: {
      title: "Bot lab",
      sub: "Heads-up",
      close: "Đóng Bot lab",
      lang_group: "Ngôn ngữ",
      lock_title: "Nhập mã Bot lab của bạn",
      lock_what: "Xem bot heads-up của chúng tôi chơi thế nào ở mọi spot.",
      lock_code: "Mã Bot lab",
      lock_go: "Mở khóa",
      lock_close: "Đóng",
      lock_checking: "Đang kiểm tra...",
      lock_empty: "Hãy nhập mã bạn được cấp.",
      lock_unknown: "Mã không đúng. Kiểm tra lỗi gõ rồi thử lại.",
      lock_notlab: "Mã này không phải mã Bot lab.",
      lock_many: "Bạn đã thử quá nhiều lần. Đợi vài phút rồi thử lại.",
      lock_off: "Mã này đã bị tắt.",
      lock_expired: "Mã này đã hết hạn.",
      lock_used: "Mã này đã được dùng rồi.",
      lock_net: "Không kết nối được máy chủ. Hãy thử lại.",
      lock_again: "Thiết bị này cần nhập lại mã Bot lab.",
      unlocked_toast: "Đã mở khóa Bot lab.",
      seat_h: "Vị trí của bot",
      seat_sb: "Bot ở SB (button)",
      seat_bb: "Bot ở BB",
      cards_h: "Bài của bot",
      board_h: "Bài chung",
      slot_hole: "Lá bài {n} của bot",
      slot_board: "Lá bài chung {n}",
      slot_empty: "trống",
      pick_for_hole: "Chọn lá bài {n} của bot",
      pick_flop: "Chọn flop: lá {n}/3",
      pick_turn: "Chọn lá turn",
      pick_river: "Chọn lá river",
      pick_rank: "Giá trị",
      pick_suit: "Chất",
      pick_rank_first: "chọn giá trị trước",
      pick_used: "đã được dùng",
      pick_selected: "Đã chọn {card}.",
      pick_done: "Đóng",
      pick_remove: "Bỏ lá này",
      pick_type: "Hoặc gõ bài",
      pick_type_go: "Dùng",
      bad_two: "Cần đúng hai lá, ví dụ AhKd.",
      bad_board: "Tối đa năm lá bài chung, ví dụ Ks7d2c.",
      bad_card: "\"{tok}\" không phải lá bài. Gõ giá trị rồi chất, ví dụ Ah hoặc Td.",
      bad_dup: "Lá {card} bị dùng hai lần.",
      r_A: "Át", r_K: "Già", r_Q: "Đầm", r_J: "Bồi", r_T: "Mười", r_9: "Chín",
      r_8: "Tám", r_7: "Bảy", r_6: "Sáu", r_5: "Năm", r_4: "Bốn", r_3: "Ba", r_2: "Hai",
      s_s: "bích", s_h: "cơ", s_d: "rô", s_c: "chuồn",
      card_name: "{rank} {suit}",
      hist_h: "Diễn biến ván",
      hist_start: "Đầu ván",
      hist_back: "Quay lại: {what}",
      hist_back_start: "Quay lại đầu ván",
      hist_now: "{what} (hiện tại)",
      who_bot: "Bot",
      who_opp: "Đối thủ",
      st_preflop: "Preflop", st_flop: "Flop", st_turn: "Turn", st_river: "River",
      v_fold: "bỏ bài",
      v_check: "check",
      v_call: "theo {x}bb",
      v_call0: "theo",
      v_limp: "limp (theo 0.5bb)",
      v_limp_short: "limp",
      v_bet: "cược {x}bb",
      v_raise: "tố lên {x}bb",
      v_allin: "all-in ({x}bb)",
      v_allin0: "all-in",
      v_bet_frac: "cược {f}",
      frac_pot: "pot",
      frac_x_pot: "{x} lần pot",
      frac_pct_pot: "{x}% pot",
      ans_mix: "Bot {parts}.",
      ans_pure: "Bot {part}.",
      ans_and: "và",
      ans_pct: "{part} {p}%",
      ans_hint: "Chạm vào một nước để chơi tiếp.",
      ans_hint1: "Chạm vào để chơi tiếp.",
      ans_row: "{what}, {p}%. Chơi nước này.",
      tag_solved: "Spot đã giải",
      tag_solved_raked: "Spot đã giải, có rake",
      tag_trained: "Bot tự luyện, vẫn đang học",
      tag_live: "Giải riêng cho ván này",
      det_live: "Vừa giải riêng cho đúng ván này: {iters} vòng lặp trong {ms} ms, sai lệch không quá {expl}% pot so với cách chơi hoàn hảo.",
      need_cards: "Chọn hai lá bài của bot để xem bot chơi thế nào.",
      need_flop: "Chọn flop: 3 lá.",
      need_turn: "Chọn lá turn.",
      need_river: "Chọn lá river.",
      opp_h: "Đối thủ ({seat}) làm gì?",
      m_fold: "Bỏ bài",
      m_check: "Check",
      m_call: "Theo {x}bb",
      m_bet_h: "Cược",
      m_raise_h: "Tố lên",
      m_allin: "All-in",
      m_x: "{x}x",
      m_third: "1/3 pot",
      m_half: "1/2 pot",
      m_pot: "pot",
      m_other: "Mức khác (bb)",
      m_other_go_bet: "Cược",
      m_other_go_raise: "Tố lên",
      m_range: "Nhập mức từ {lo}bb đến {hi}bb.",
      over_fold: "Ván đã kết thúc: {seat} bỏ bài, {win} thắng pot.",
      over_show: "Ván đã kết thúc: hai bên lật bài.",
      over_allin: "Ván đã kết thúc: cả hai bên đều all-in.",
      again: "Chơi lại từ đầu",
      thinking: "Đang tính...",
      retrying: "Bot đang bận một chút. Đang thử lại...",
      retry: "Thử lại",
      retry_in: "Thử lại sau {s} giây",
      back_one: "Quay lại một nước",
      err_bad_request: "Spot này bị lỗi. Hãy chơi lại ván từ đầu.",
      err_bad_seat: "Hãy chọn vị trí của bot trước.",
      err_bad_cards: "Không đọc được lá bài. Hãy chọn lại.",
      err_no_cards: "Hãy chọn hai lá bài của bot trước.",
      err_too_many_actions: "Quá nhiều nước đi cho một ván. Hãy quay lại vài nước.",
      err_bad_action: "Không đọc được một nước đi. Hãy quay lại một nước rồi thử lại.",
      err_slow: "Bạn thao tác hơi nhanh: thử lại sau {wait} giây.",
      err_busy: "Bot lab đang bận. Hãy thử lại sau một phút.",
      err_inflight: "Bot đang trả lời câu hỏi khác. Đang thử lại...",
      err_not_installed: "Bot hiện không hoạt động. Hãy thử lại sau.",
      err_starting: "Bot đang khởi động. Đang thử lại...",
      err_timeout: "Bot trả lời quá lâu. Đang thử lại...",
      err_no_answer: "Bot không trả lời. Đang thử lại...",
      err_rule: "Nước đi này không hợp lệ ở đây.",
      err_http: "Bot lab không trả lời được ({n}). Hãy thử lại.",
      err_net: "Không kết nối được máy chủ. Hãy thử lại.",
      det_h: "Chi tiết",
      det_spot: "{street}: pot {pot}bb. Stack còn lại: SB {sb}bb, BB {bb}bb.",
      det_solved: "Spot này đã được giải ({line}), nên bot chơi theo chiến lược của solver.",
      line_SRP: "pot đơn",
      line_3BP: "pot 3-bet",
      line_4BP: "pot 4-bet",
      det_trained: "Spot này chưa được giải, nên câu trả lời đến từ bot tự luyện, vẫn đang học. Lý do: {why}.",
      det_trained_plain: "Câu trả lời đến từ bot tự luyện, vẫn đang học.",
      det_all: "Tỉ lệ từng nước đi",
      det_bp: "Tần suất của bot tự luyện, để so sánh",
      det_bp_unknown: "Bot tự luyện chưa gặp spot này; nó sẽ check hoặc theo.",
      det_draw: "Nếu chơi một ván ngay bây giờ, bot sẽ {what}.",
      det_note: "Bot được huấn luyện với stack 100bb và không bao giờ thấy bài của đối thủ. Câu trả lời của bot đã huấn luyện sẽ thay đổi khi nó tiếp tục học.",
      det_trans_h: "Cách bot quy đổi các mức cược nó chưa được luyện",
      det_trans: "Nước {n}: {seat} {real} ({frac} lần pot), được hiểu là {as}.",
      det_frame: "Board đã giải {board}, node {node}.",
      det_rule: "Máy chủ báo: {msg}",
      use_h: "Ai đang dùng phòng thí nghiệm",
      use_load: "Đang đọc {days} ngày gần nhất...",
      use_none: "Không ai hỏi bot điều gì trong {days} ngày gần nhất.",
      use_total: "{n} câu hỏi trong {days} ngày gần nhất.",
      use_row: "{code}{note}: {n} câu hỏi, {dev} thiết bị, {ip} địa chỉ, phút bận nhất {peak}, thường cách nhau {gap}s, lần cuối {ago}.",
      use_off: " (đã tắt)",
      use_v_person: "Có vẻ là người.",
      use_v_machine: "Có vẻ là máy.",
      use_v_resale: "Có vẻ bị chia sẻ hoặc bán lại.",
      use_v_quiet: "Yên ắng.",
      use_s_speed: "hỏi nhanh hơn bất kỳ ai có thể gõ",
      use_s_sweep: "gần như mỗi câu hỏi một bài mới, hàng trăm câu: đang quét",
      use_s_devices: "một mã trên nhiều thiết bị",
      use_s_places: "cùng một thiết bị hỏi từ hai nơi cùng lúc",
      use_s_clock: "hỏi suốt ngày đêm",
      use_err: "Không đọc được mức sử dụng ({n}).",
      use_ago_m: "{n} phút trước",
      use_ago_h: "{n} giờ trước",
      use_ago_d: "{n} ngày trước",
      line_h: "Gõ ở đây",
      line_go: "Đi",
      line_help: "Phím: R ván mới (giữ vị trí, u để hoàn tác), H rồi bài của hero và Enter, E rồi stack hiệu dụng và Enter. Bài gõ kiểu AhKd; giữa ván, bấm R rồi gõ bài để sang ván mới. Nước đi: f bỏ bài, c check/theo, a all-in, gõ số là cược hoặc tố lên số bb đó. u lùi một nước, n ván tiếp (đổi vị trí).",
      desk_h: "Phím từ phần mềm poker",
      desk_what: "Chơi trên phần mềm poker ở máy này? Một script AutoHotkey nhỏ chuyển phím của lab từ cửa sổ phần mềm: bấm f, c, số tiền hoặc lá bài khi phần mềm đang ở trước, trình duyệt sẽ hiện lên với phím đã nằm trong ô. Không cần click.",
      desk_get: "Tải botlab-keys.ahk",
      desk_how: "Cần AutoHotkey v2 (tải từ autohotkey.com). Chạy script, click vào phần mềm poker rồi bấm Ctrl+Alt+P một lần. ScrollLock tạm dừng, Ctrl+Alt+T giữ cửa sổ này luôn ở trên.",
      next_hand: "Ván tiếp",
      p_cards: "Bài của bot? Bot ở {seat}, stack hiệu dụng {eff}bb. Gõ 1 để đổi sang BB, 2 sang SB.",
      p_bot: "Enter: bot {what}. Hoặc gõ nước bot thực sự đã đi.",
      p_opp_facing: "Đối thủ ({seat})? f bỏ bài, c theo {x}bb, gõ số từ {lo} đến {hi} để tố, a all-in.",
      p_opp_free: "Đối thủ ({seat})? c check, gõ số từ {lo} đến {hi} để cược, a all-in.",
      p_opp_plain: "Đối thủ ({seat})? f bỏ bài, c check/theo, hoặc gõ số bb.",
      p_flop: "Flop? Ba lá, ví dụ Ks7h2c.",
      p_turn: "Lá turn?",
      p_river: "Lá river?",
      p_over: "Enter: ván tiếp. Bot chuyển sang {seat}. R: ván mới, giữ vị trí.",
      play_draw: "Chơi theo bot: {what}",
      line_bad: "Không hiểu \"{tok}\".",
      line_nosize: "\"{tok}\" cần mức cược, ví dụ 7 hoặc 2.5.",
      line_seat_late: "Chọn vị trí trước khi có nước đi, hoặc gõ n để ván mới.",
      line_many: "Quá bảy lá bài.",
      line_over: "Ván đã kết thúc: gõ n để sang ván tiếp.",
      tg_pad: "Bàn phím bài",
      tg_auto: "Bot tự chơi",
      tg_kb: "Bàn phím máy",
      p_played: "Bot {what}.",
      p_opp_short: "Đối thủ ({seat})?",
      played_h: "Bot {what}. Nếu ở bàn bạn chơi khác, chạm nước đó ở đây.",
      key_ok: "OK",
      key_del: "Xóa",
      key_seat: "Bot ở {seat}. Chạm để đổi",
      stacks_h: "Stack hiệu dụng (bb)",
      stacks_reset: "Đặt lại 100",
      stacks_bad: "Stack là số từ 2 đến 1000.",
      tag_approx: "Chiến lược {n}bb áp dụng ở {x}bb",
      act_h: "Nước đi của bot",
      p_hero: "Bài của hero (của bot), rồi Enter. Ví dụ AsKs, hoặc AsKs sb để đặt luôn vị trí.",
      p_stack: "Stack hiệu dụng (bb), rồi Enter. Hiện tại {x}bb.",
      line_hero_bad: "Bài của hero là hai lá, ví dụ AsKs (có thể thêm vị trí: sb hoặc bb).",
      line_newhand: "Enter: ván mới với {cards}. Escape: xóa.",
      act_fold: "Bỏ bài", act_check: "Check", act_call: "Theo", act_bet: "Cược", act_raise: "Tố lên", act_allin: "All-in",
      act_limp: "Theo",
      act_label: "Nước đi của bot: {what}",
      act_enter: "Enter để chơi",
      act_then: "Tiếp theo: {what}",
      act_over: "Hết ván",
      act_over_hint: "Enter: ván tiếp (đổi vị trí). R: ván mới, giữ vị trí.",
      act_wait_cards: "Bài của hero?",
      act_wait_hero: "Gõ bài của hero, rồi Enter",
      act_wait_stack: "Gõ stack hiệu dụng, rồi Enter",
      act_wait_opp: "Đến lượt đối thủ ({seat})",
      act_wait_flop: "Flop?", act_wait_turn: "Turn?", act_wait_river: "River?",
      act_mix: "Spot trộn: {parts}",
      act_pot: "Pot {x}bb",
      act_eff: "{x}bb hiệu dụng",
    },
  };

  const RANKS = "AKQJT98765432";
  const SUITS = "shdc";
  const SUIT_SYM = { s: "♠", h: "♥", d: "♦", c: "♣" };
  const STREETS = ["preflop", "flop", "turn", "river"];

  function t(lang, key, vars) {
    const tbl = I18N[lang] || I18N.en;
    let s = tbl[key];
    if (s == null) s = I18N.en[key];
    if (s == null) return key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m));
    return s;
  }

  /* 2.50 -> "2.5", 6.6000001 -> "6.6", 100 -> "100" */
  function num(x) {
    const n = Math.round(Number(x) * 100) / 100;
    return String(n);
  }

  function normCard(tok) {
    if (!tok || tok.length !== 2) return null;
    let r = tok[0].toUpperCase();
    if (r === "1") return null;
    const s = tok[1].toLowerCase();
    if (RANKS.indexOf(r) < 0 || SUITS.indexOf(s) < 0) return null;
    return r + s;
  }

  /* "Ah Kd", "ahkd", "10h" -> {cards:["Ah","Kd"]} or {bad:"xx"} or {dup:"Ah"} */
  function parseCards(str) {
    const s = String(str || "").replace(/10/g, "T").replace(/[\s,]+/g, "");
    const cards = [];
    for (let i = 0; i < s.length; i += 2) {
      const tok = s.slice(i, i + 2);
      const c = normCard(tok);
      if (!c) return { bad: tok };
      if (cards.indexOf(c) >= 0) return { dup: c };
      cards.push(c);
    }
    return { cards };
  }

  function cardName(lang, c) {
    return t(lang, "card_name", { rank: t(lang, "r_" + c[0]), suit: t(lang, "s_" + c[1]) });
  }

  function cardText(c) { return (c[0] === "T" ? "10" : c[0]) + SUIT_SYM[c[1]]; }

  /* a pot fraction in plain words: 0.33 -> "1/3 pot" */
  function fracLabel(lang, f) {
    if (f == null || !(f > 0)) return "";
    const named = [[0.25, "1/4"], [1 / 3, "1/3"], [0.5, "1/2"], [2 / 3, "2/3"], [0.75, "3/4"]];
    for (const [v, lab] of named) if (Math.abs(f - v) < 0.02) return lab + " " + t(lang, "frac_pot");
    if (Math.abs(f - 1) < 0.02) return t(lang, "frac_pot");
    if (f > 1) return t(lang, "frac_x_pot", { x: num(Math.round(f * 10) / 10) });
    return t(lang, "frac_pct_pot", { x: Math.round(f * 100) });
  }

  /* one move in words, third person: "raises to 7.5bb" */
  function moveWords(lang, m, street) {
    const k = m.kind;
    if (k === "fold") return t(lang, "v_fold");
    if (k === "check") return t(lang, "v_check");
    if (k === "call") {
      if (m.limp) return t(lang, "v_limp");
      return m.amt != null ? t(lang, "v_call", { x: num(m.amt) }) : t(lang, "v_call0");
    }
    if (k === "allin") return m.to != null ? t(lang, "v_allin", { x: num(m.to) }) : t(lang, "v_allin0");
    let w = t(lang, k === "bet" ? "v_bet" : "v_raise", { x: num(m.to) });
    if (street && street !== "preflop" && m.pot_frac != null) {
      const f = fracLabel(lang, m.pot_frac);
      if (f) w += " (" + f + ")";
    }
    return w;
  }

  /* the server's mix entry -> move ({kind,to,amt,pot_frac}); "call 1.5" carries its amount in the label */
  function mixMove(m, street) {
    const out = { kind: m.kind, to: m.to, pot_frac: m.pot_frac };
    if (m.kind === "call") {
      const x = parseFloat(String(m.label || "").replace(/^call\s*/, ""));
      if (!isNaN(x)) out.amt = x;
      if (street === "preflop" && x === 0.5) out.limp = true;
    }
    return out;
  }

  /* the mix rows worth showing: 0.5% or more, biggest first */
  function mainRows(mix) {
    return (mix || []).map((m, i) => ({ m, i, p: Math.round((m.p || 0) * 100) }))
      .filter((r) => (r.m.p || 0) >= 0.005)
      .sort((a, b) => b.m.p - a.m.p);
  }

  /* the words for one move in the sentence: a bet as its share of the pot
     when that share has a plain name ("bets 1/3 pot"), else in bb */
  function sentenceWords(lang, m, street) {
    if (m.kind === "allin") return t(lang, "v_allin0");
    if (m.limp) return t(lang, "v_limp_short");
    if (m.kind === "bet" && street && street !== "preflop" && m.pot_frac != null) {
      const f = fracLabel(lang, m.pot_frac);
      if (f && f.indexOf("%") < 0) return t(lang, "v_bet_frac", { f });
    }
    return moveWords(lang, Object.assign({}, m, { pot_frac: null }), street);
  }

  /* the one sentence: "The bot checks 58% and bets 1/3 pot 42%." */
  // the pill over an answer: where the mix came from
function tagOf(d) {
  if (d.source === "live") return { key: "tag_live", solved: true };
  if (d.source === "solver") return { key: d.solver && d.solver.raked ? "tag_solved_raked" : "tag_solved", solved: true };
  return { key: "tag_trained", solved: false };
}

function answerSentence(lang, decision, street) {
    const rows = mainRows(decision && decision.mix);
    if (!rows.length) return "";
    if (rows[0].m.p >= 0.995) return t(lang, "ans_pure", { part: moveWords(lang, mixMove(rows[0].m, street), street) });
    const parts = rows.map((r) => t(lang, "ans_pct", { part: sentenceWords(lang, mixMove(r.m, street), street), p: r.p }));
    const last = parts.pop();
    const joined = parts.length ? parts.join(", ") + " " + t(lang, "ans_and") + " " + last : last;
    return t(lang, "ans_mix", { parts: joined });
  }

  /* every size worth a key between the minimum and the all-in: the minimum
     itself, then a ladder whose step grows with the size (0.5bb to 5bb,
     1bb to 10, 2bb to 20, 5bb to 50, 10bb to 100, 25bb to 200, 50bb
     beyond), the all-in left to its own key */
  function sizeLadder(lo, hi) {
    const steps = [[5, 0.5], [10, 1], [20, 2], [50, 5], [100, 10], [200, 25], [Infinity, 50]];
    const out = [];
    if (lo == null || hi == null || !(hi > lo)) return out;
    const r2 = (x) => Math.round(x * 100) / 100;
    let x = r2(Math.ceil(lo * 2 - 1e-9) / 2);       // the first half-blind at or above the minimum
    if (x > lo + 1e-9) out.push(r2(lo));            // an off-grid minimum gets its own key
    while (x < hi - 1e-9 && out.length < 40) {
      out.push(x);
      const step = steps.find(([upto]) => x < upto - 1e-9)[1];
      x = r2(Math.floor(x / step + 1e-9) * step + step);
    }
    return out;
  }

  /* the opponent's legal moves at a spot the server described. Only what
     the rules allow: fold/call facing a bet, check otherwise, and raise
     sizes strictly inside the legal band plus the all-in. */
  function legalMoves(spot) {
    const out = { basic: [], sizes: [], verb: null, min: null, max: null };
    if (!spot || spot.finished || !spot.to_act || spot.board_needed > 0) return out;
    const seat = spot.to_act;
    const tc = Number(spot.to_call || 0);
    if (tc > 0) {
      out.basic.push({ kind: "fold" });
      out.basic.push({ kind: "call", amt: tc });
    } else {
      out.basic.push({ kind: "check" });
    }
    if (spot.raise_min == null || spot.raise_max == null) return out;
    const lo = Number(spot.raise_min), hi = Number(spot.raise_max);
    const behind = Number((spot.stacks || {})[seat] || 0);
    const put = hi - behind;              // this seat's chips in on this street
    const level = put + tc;               // the bet it faces
    const verb = tc > 0 || spot.street === "preflop" ? "raise" : "bet";
    out.verb = verb; out.min = lo; out.max = hi;
    let cands;
    if (spot.street === "preflop") {
      cands = [2.5, 3, 4].map((x) => ({ to: level * x, tag: level > 1 ? "x" : "bb", x }));
    } else {
      const base = Number(spot.pot) + tc;
      cands = [[1 / 3, "third"], [0.5, "half"], [1, "pot"]].map(([f, tag]) => ({ to: level + f * base, tag }));
    }
    const seen = new Set();
    for (const c of cands) {
      const to = spot.street === "preflop" ? Math.round(c.to * 10) / 10 : Math.floor(c.to * 10 + 1e-6) / 10;
      if (to < lo - 1e-9 || to >= hi - 1e-9 || seen.has(to)) continue;
      seen.add(to);
      out.sizes.push({ kind: verb, to, tag: c.tag, x: c.x });
    }
    out.sizes.push({ kind: "allin", to: hi, tag: "allin" });
    out.ladder = sizeLadder(lo, hi).map((to) => ({ kind: verb, to }));
    return out;
  }

  /* which street each action was on (0 preflop .. 3 river), by the
     heads-up rules: a call closes the street except the SB's opening limp;
     a check closes it when it is the second action of the street (preflop,
     the BB's check after a limp). */
  function streetsOf(actions) {
    const out = [];
    let st = 0, n = 0;
    for (const a of actions) {
      out.push(st);
      let closes = false;
      if (a.kind === "call") closes = !(st === 0 && n === 0);
      else if (a.kind === "check") closes = n >= 1;
      n += 1;
      if (closes) { st += 1; n = 0; }
    }
    return { of: out, now: st };
  }

  /* ---------------- the typed line ----------------
     One box, read in the light of the hand so far. Tokens, in order:
       sb | bb | 1 | 2        the bot's seat (1 = BB, 2 = SB), before the cards
       AhKd, Ks7h2c, 4d       cards: the first two are the bot's, the rest the board
       f  c  a                fold, check/call, all-in (c means what fits:
                              a call facing a bet, else a check; x and k
                              are not move keys. The words "check" and
                              "call" are taken as typed)
       7  2.5  b7             a bet or raise TO that many bb (bet or raise by the spot)
       u                      back one move
       n                      the next hand: cards gone, seats swapped
       r                      a new hand in the same seat (the reset key)
       e85  85/115  /         the effective stack: 85bb (the shorter of two), / is 100
     Heads-up only the effective stack plays: chips beyond the shorter
     stack never go in, so one number is the whole depth.
     Every move's seat is the seat to act by the heads-up rules. */
  function tokenize(str) {
    const out = [];
    const raw = String(str || "").trim().toLowerCase().split(/[\s,;]+/).filter(Boolean);
    for (const tok of raw) {
      if (tok === "sb" || tok === "bb") { out.push({ t: "seat", seat: tok.toUpperCase() }); continue; }
      if (tok === "1" || tok === "2") { out.push({ t: "seat", seat: tok === "1" ? "BB" : "SB", digit: true, tok }); continue; }
      // "10h" is the ten of hearts, but "10" alone is a bet of ten: the swap
      // to T happens only where the token then reads as cards
      const asCards = tok.replace(/10/g, "t");
      if (/^([2-9tjqka][shdc])+$/.test(asCards)) {
        const p = parseCards(asCards);
        if (p.bad) return { bad: p.bad };
        if (p.dup) return { dup: p.dup };
        out.push({ t: "cards", cards: p.cards });
        continue;
      }
      if (tok === "f" || tok === "fold") { out.push({ t: "move", kind: "fold" }); continue; }
      if (tok === "check" || tok === "chk") { out.push({ t: "move", kind: "check" }); continue; }
      if (tok === "c" || tok === "call" || tok === "l" || tok === "limp") { out.push({ t: "move", kind: "call" }); continue; }
      if (tok === "a" || tok === "ai" || tok === "allin" || tok === "all-in" || tok === "shove" || tok === "jam") { out.push({ t: "move", kind: "allin" }); continue; }
      if (tok === "u" || tok === "undo" || tok === "back") { out.push({ t: "undo" }); continue; }
      if (tok === "n" || tok === "new" || tok === "next") { out.push({ t: "new" }); continue; }
      if (tok === "r" || tok === "reset") { out.push({ t: "reset" }); continue; }
      const r2 = (x) => Math.round(parseFloat(x) * 100) / 100;
      let m = /^(b|bet)?(\d+(?:\.\d+)?)(bb)?$/.exec(tok);
      if (m) { out.push({ t: "move", kind: "size", to: r2(m[2]) }); continue; }
      // the effective stack: "e85", or both stacks "85/115" (the shorter
      // plays), or "/" alone for 100
      m = /^e(\d+(?:\.\d+)?)(bb)?$/.exec(tok);
      if (m) { out.push({ t: "stack", eff: r2(m[1]) }); continue; }
      m = /^(\d+(?:\.\d+)?)?\/(\d+(?:\.\d+)?)?$/.exec(tok);
      if (m && (tok === "/" || (m[1] && m[2]))) {
        out.push({ t: "stack", eff: tok === "/" ? 100 : Math.min(r2(m[1]), r2(m[2])) });
        continue;
      }
      if (/^(b|bet|e)$/.test(tok)) return { nosize: tok };
      return { bad: tok };
    }
    return { tokens: out };
  }

  /* the heads-up order of play, replayed over the actions so far: whose
     turn it is, whether they face a bet, and the street. Preflop the SB
     acts first and faces the blind; after the flop the BB acts first with
     nothing to call. A call closes the street except the SB's opening
     limp; a check closes it when it answers a check (or a limp). */
  function replay(actions) {
    let st = 0, n = 0, facing = true, first = "SB", over = false;
    for (const a of actions) {
      if (over) break;
      let closes = false;
      if (a.kind === "fold") { over = true; break; }
      if (a.kind === "call") {
        if (st === 0 && n === 0) facing = false;   // the limp: the BB has the option
        else closes = true;
      } else if (a.kind === "check") {
        closes = n >= 1;
      } else {
        facing = true;                              // bet, raise, all-in
      }
      n += 1;
      if (closes) { st += 1; n = 0; first = "BB"; facing = false; }
    }
    const toAct = n % 2 === 0 ? first : (first === "SB" ? "BB" : "SB");
    return { toAct, facing, street: Math.min(st, 3), n, over: over || st > 3 };
  }

  /* the typed tokens applied to the hand so far: the new state, or one
     problem {code, tok}. Never touches the given state. */
  function applyTokens(state, tokens) {
    const s = {
      seat: state.seat,
      cards: (state.cards || []).filter(Boolean).slice(),
      board: (state.board || []).slice(),
      actions: (state.actions || []).map((a) => Object.assign({}, a)),
      reset: false,
    };
    const other = (x) => (x === "SB" ? "BB" : "SB");
    for (const tk of tokens) {
      if (tk.t === "new") {
        s.seat = other(s.seat); s.cards = []; s.board = []; s.actions = []; s.reset = true;
      } else if (tk.t === "reset") {
        s.cards = []; s.board = []; s.actions = []; s.reset = true;
      } else if (tk.t === "stack") {
        // a new stack starts the hand over (cards and board kept): no
        // earlier decision stands on old chips
        if (!stackOk(tk.eff)) return { code: "stacks_bad" };
        s.eff = tk.eff;
        s.actions = [];
      } else if (tk.t === "undo") {
        if (s.actions.length) s.actions.pop();
        else if (s.board.length) s.board.pop();
        else s.cards = [];
      } else if (tk.t === "seat") {
        // a digit is a seat only while the cards are still to come: once
        // they are in, "2" is a raise to 2bb
        if (tk.digit && s.cards.length >= 2) {
          const r = replay(s.actions);
          if (r.over) return { code: "line_over" };
          s.actions.push({ seat: r.toAct, kind: r.facing || r.street === 0 ? "raise" : "bet", to: Number(tk.tok) });
          continue;
        }
        if (s.actions.length) return { code: "line_seat_late" };
        s.seat = tk.seat;
      } else if (tk.t === "cards") {
        for (const c of tk.cards) {
          if (s.cards.indexOf(c) >= 0 || s.board.indexOf(c) >= 0) return { code: "bad_dup", tok: c };
          if (s.cards.length < 2) s.cards.push(c);
          else if (s.board.length < 5) s.board.push(c);
          else return { code: "line_many" };
        }
      } else if (tk.t === "move") {
        if (s.cards.length < 2) return { code: "need_cards" };
        const r = replay(s.actions);
        if (r.over) return { code: "line_over" };
        const a = { seat: r.toAct };
        if (tk.kind === "size") {
          a.kind = r.facing || r.street === 0 ? "raise" : "bet";
          a.to = tk.to;
        } else if (tk.kind === "call") {
          // c means what fits: a call facing a bet, else a check
          a.kind = r.facing ? "call" : "check";
          if (r.street === 0 && r.n === 0) a.limp = true;
        } else if (tk.kind === "check") {
          // "check" typed facing a bet stays a check: the server refuses it
          // and says why, which beats a quiet call at a live table
          a.kind = "check";
        } else {
          a.kind = tk.kind;
        }
        s.actions.push(a);
      }
    }
    return { state: s };
  }

  /* the request the server gets: everything, every time */
  function buildRequest(state) {
    return {
      bot: state.seat,
      cards: (state.cards || []).join(""),
      opp_cards: "",
      board: (state.board || []).join(""),
      stack: 100,
      // heads-up the effective stack is the depth: both seats get it
      stacks: state.eff != null ? { SB: Number(state.eff), BB: Number(state.eff) } : undefined,
      actions: (state.actions || []).map((a) => {
        const o = { seat: a.seat, kind: a.kind };
        if ((a.kind === "bet" || a.kind === "raise") && a.to != null) o.to = a.to;
        return o;
      }),
    };
  }

  /* a server refusal in the reader's language */
  function errorText(lang, j) {
    const code = j && j.code;
    if (code && I18N.en["err_" + code]) return t(lang, "err_" + code, { wait: j.wait || 60 });
    return (j && j.error) || t(lang, "err_bad_request");
  }

  /* a redeem refusal in the reader's language (the billing endpoint words
     its reasons in English; these are the ones a Bot lab code can meet) */
  function redeemText(lang, j) {
    if (!j) return t(lang, "lock_net");
    if (j.net) return t(lang, "lock_net");
    if (j.locked || j.many) return t(lang, "lock_many");
    if (j.signin || j.unknown) return t(lang, "lock_unknown");
    const r = String(j.reason || "");
    if (/switched off/i.test(r)) return t(lang, "lock_off");
    if (/expired/i.test(r)) return t(lang, "lock_expired");
    if (/already been used/i.test(r)) return t(lang, "lock_used");
    if (/not recognised/i.test(r)) return t(lang, "lock_unknown");
    if (/enter the code/i.test(r)) return t(lang, "lock_empty");
    return lang === "en" && r ? r : t(lang, "lock_unknown");
  }

  const core = { I18N, t, num, usageLines, agoWords, parseCards, cardName, cardText, fracLabel, moveWords, mixMove,
    mainRows, answerSentence, legalMoves, streetsOf, buildRequest, errorText, redeemText,
    tokenize, replay, applyTokens, sizeLadder };
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  if (typeof document === "undefined") return;

  /* ------------------------------------------------------------------ */
  /* the page                                                            */
  /* ------------------------------------------------------------------ */
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage[k] = v; } catch (e) {} }
  function load(k) { try { return localStorage[k]; } catch (e) { return undefined; } }

  function touchy() {
    try { return (window.matchMedia && matchMedia("(pointer: coarse)").matches) || navigator.maxTouchPoints > 0; }
    catch (e) { return false; }
  }

  function defaultLang() {
    const saved = load("osBotLabLang");
    if (saved === "en" || saved === "vi") return saved;
    const nav = (navigator.language || "").toLowerCase();
    return nav.indexOf("vi") === 0 ? "vi" : "en";
  }

  const lab = {
    lang: defaultLang(),
    unlocked: false,
    owner: false,         // the owner sees who is using the lab
    ready: null,          // resolves once /api/billing/me has answered
    seat: "SB",
    cards: ["Ah", "Kd"],  // a sensible default: the first answer needs no taps
    demo: true,           // still the untouched default hand (see leaveDemo)
    board: [],
    boardWant: 0,         // board cards the street in play needs
    boardMemory: [],      // the board before going back, dealt again on the way forward
    actions: [],
    last: null,           // the last good answer
    err: null,            // the last refusal {text, detail, retry}
    busy: false,
    pending: false,
    spinTimer: null,
    slot: null,           // the card slot the picker fills: {g:"hole"|"board", i}
    rank: null,
    retryTimer: null,
    pad: load("osBotLabPad") !== "0",   // the on-screen keypad: keys for the mouse, hotkeys for the keyboard
    auto: load("osBotLabAuto") !== "0",   // the bot plays its own draw at once
    kb: false,            // the phone's keyboard, on top of the pad
    hold: false,          // after going back: show the bot's spot instead of auto-playing it again
    played: null,         // the bot's last auto-played decision {decision, street, seat, n, a, words}
    padRank: null,
    eff: loadEff(),       // the effective stack in bb: kept from hand to hand until a new one is typed
    entry: null,          // "hero" after H (cards, then Enter), "stack" after E (a number, then Enter)
    undoReset: null,      // the hand R cleared: u right after brings it back
  };

  function stackOk(x) { return typeof x === "number" && isFinite(x) && x >= 2 && x <= 1000; }
  function loadEff() {
    const x = parseFloat(load("osBotLabEff"));
    if (stackOk(x)) return x;
    try {
      // the two stacks an older page kept: the shorter one is the effective stack
      const j = JSON.parse(load("osBotLabStacks") || "");
      if (j && stackOk(j.SB) && stackOk(j.BB)) return Math.min(j.SB, j.BB);
    } catch (e) { /* fresh */ }
    return 100;
  }
  function storeEff() { store("osBotLabEff", String(lab.eff)); }
  const L = (k, v) => t(lab.lang, k, v);

  function toastMsg(s) {
    const el = $("toast");
    if (!el) return;
    el.textContent = s;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 3000);
  }

  /* ---------------- the toolbar button and the unlock prompt ---------------- */

  function hiddenByChoice() { return load("osBotLabHide") === "1"; }

  function showButton() {
    const b = $("botlab-btn");
    if (b) b.style.display = lab.unlocked && hiddenByChoice() ? "none" : "";
    const sec = $("set-botlab-section");
    if (sec) sec.style.display = lab.unlocked ? "" : "none";
    const chk = $("chk-botlab");
    if (chk) chk.checked = !hiddenByChoice();
  }

  function lockOpen(msg) {
    const box = $("bl-lock"), btn = $("botlab-btn");
    if (!box || !btn) return;
    applyLang();
    box.hidden = false;
    const r = btn.getBoundingClientRect();
    const w = Math.min(320, window.innerWidth - 32);
    const left = Math.max(16, Math.min(r.right - w, window.innerWidth - w - 16));
    box.style.width = w + "px";
    box.style.left = left + "px";
    box.style.top = Math.round(r.bottom + 8) + "px";
    btn.setAttribute("aria-expanded", "true");
    $("bl-redeem-msg").textContent = msg || "";
    $("bl-code").focus();
  }

  function lockClose(back) {
    const box = $("bl-lock");
    if (!box || box.hidden) return;
    box.hidden = true;
    const btn = $("botlab-btn");
    if (btn) btn.setAttribute("aria-expanded", "false");
    if (back !== false && btn) btn.focus();
  }

  async function redeem(e) {
    if (e) e.preventDefault();
    const box = $("bl-code"), msg = $("bl-redeem-msg"), go = $("bl-redeem");
    const code = (box.value || "").trim();
    if (!code) { msg.textContent = L("lock_empty"); box.setAttribute("aria-invalid", "true"); box.focus(); return; }
    box.removeAttribute("aria-invalid");
    msg.textContent = L("lock_checking");
    go.disabled = true;
    let j = null;
    try {
      const r = await fetch("/api/billing/redeem", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      j = r.status === 429 ? { ok: false, many: true } : await r.json();
    } catch (err) {
      j = { ok: false, net: true };
    }
    go.disabled = false;
    if (j.ok && j.feature === "botlab") {
      msg.textContent = "";
      box.value = "";
      lab.unlocked = true;
      store("osBotLabHide", null);
      showButton();
      lockClose(false);
      toastMsg(L("unlocked_toast"));
      open();
    } else {
      msg.textContent = j.ok ? L("lock_notlab") : redeemText(lab.lang, j);
      box.setAttribute("aria-invalid", "true");
      box.focus();
      box.select();
    }
  }

  async function onButton() {
    if (lab.ready) await lab.ready;
    if (!lab.unlocked) {
      const box = $("bl-lock");
      if (box && !box.hidden) lockClose();
      else lockOpen();
      return;
    }
    open();
  }

  /* ---------------- the lab ---------------- */

  function open() {
    // the modal focus manager (extras.js) remembers what had focus on open
    // and returns there on close: make that the toolbar button, not the
    // unlock prompt's button that is about to disappear
    const btn = $("botlab-btn");
    if (btn && btn.style.display !== "none") btn.focus();
    applyLang();
    $("botlab-modal").classList.remove("hidden");
    titleLab(true);
    renderAll();
    ask();
    // after the focus manager has noted the opener (it watches the class
    // change, so it runs after this function): the keyboard starts in the box
    setTimeout(() => { const box = $("bl-line"); if (box && !$("botlab-modal").classList.contains("hidden")) box.focus({ preventScroll: true }); }, 0);
  }

  function close() { $("botlab-modal").classList.add("hidden"); titleLab(false); }

  /* the tab's title starts with "Bot lab" while the lab is open: that is
     how the desktop keys script (botlab-keys.ahk) finds this window */
  const TITLE_TAG = "Bot lab - ";
  function titleLab(on) {
    const t = document.title || "";
    if (on && t.indexOf(TITLE_TAG) !== 0) document.title = TITLE_TAG + t;
    if (!on && t.indexOf(TITLE_TAG) === 0) document.title = t.slice(TITLE_TAG.length);
  }

  function applyLang() {
    const m = $("botlab-modal");
    if (m) m.setAttribute("lang", lab.lang);
    const lk = $("bl-lock");
    if (lk) lk.setAttribute("lang", lab.lang);
    document.querySelectorAll("[data-bl]").forEach((el) => { el.textContent = L(el.dataset.bl); });
    document.querySelectorAll("[data-bl-label]").forEach((el) => { el.setAttribute("aria-label", L(el.dataset.blLabel)); });
    for (const lg of ["en", "vi"]) {
      const b = $("bl-lang-" + lg);
      if (b) b.setAttribute("aria-pressed", String(lab.lang === lg));
    }
  }

  function setLang(lg) {
    lab.lang = lg;
    store("osBotLabLang", lg);
    applyLang();
    renderAll();
  }

  function used(except) {
    const all = lab.cards.concat(lab.board);
    return new Set(all.filter((c, i) => c && c !== except));
  }

  function slotCard(s) { return s.g === "hole" ? lab.cards[s.i] : lab.board[s.i]; }

  function boardShown() {
    return Math.max(lab.board.length, lab.boardWant, lab.slot && lab.slot.g === "board" ? lab.slot.i + 1 : 0);
  }

  function slotHTML(g, i, c) {
    const active = lab.slot && lab.slot.g === g && lab.slot.i === i;
    const name = L(g === "hole" ? "slot_hole" : "slot_board", { n: i + 1 });
    const what = c ? cardName(lab.lang, c) : L("slot_empty");
    const face = c ? `<span class="bl-r">${esc(c[0] === "T" ? "10" : c[0])}</span><span class="bl-s" aria-hidden="true">${SUIT_SYM[c[1]]}</span>` : `<span class="bl-plus" aria-hidden="true">+</span>`;
    return `<button type="button" class="bl-slot${c ? " bl-c" + c[1] : " bl-empty"}${active ? " active" : ""}" data-g="${g}" data-i="${i}"
      aria-label="${esc(name + ": " + what)}" aria-expanded="${active ? "true" : "false"}" aria-controls="bl-picker">${face}</button>`;
  }

  function renderCards() {
    $("bl-hole").innerHTML = slotHTML("hole", 0, lab.cards[0]) + slotHTML("hole", 1, lab.cards[1]);
    const n = Math.min(5, boardShown());
    const wrap = $("bl-board-wrap");
    wrap.hidden = n === 0;
    let h = "";
    for (let i = 0; i < n; i++) {
      if (i === 3 || i === 4) h += `<span class="bl-gap" aria-hidden="true"></span>`;
      h += slotHTML("board", i, lab.board[i]);
    }
    $("bl-board").innerHTML = h;
    document.querySelectorAll("#botlab-modal .bl-slot").forEach((b) => {
      b.onclick = () => {
        const s = { g: b.dataset.g, i: +b.dataset.i };
        if (lab.slot && lab.slot.g === s.g && lab.slot.i === s.i) pickerClose(true);
        else pickerOpen(s, true);
      };
    });
  }

  /* ---------------- the card picker: rank, then suit ---------------- */

  function pickerOpen(s, focus) {
    lab.slot = s;
    const c = slotCard(s);
    lab.rank = c ? c[0] : null;
    $("bl-picker").hidden = false;
    $("bl-typed").value = "";
    $("bl-typed-err").textContent = "";
    renderCards();
    renderPicker();
    if (focus) {
      const target = document.querySelector("#bl-ranks .bl-rk[tabindex='0']");
      if (target) target.focus();
    }
  }

  function pickerClose(focusSlot) {
    const s = lab.slot;
    lab.slot = null;
    lab.rank = null;
    $("bl-picker").hidden = true;
    renderCards();
    if (focusSlot && s) {
      const b = document.querySelector(`#botlab-modal .bl-slot[data-g="${s.g}"][data-i="${s.i}"]`);
      if (b) b.focus();
    }
  }

  function renderPicker() {
    const s = lab.slot;
    if (!s) return;
    const cur = slotCard(s);
    $("bl-pick-title").textContent = s.g === "hole" ? L("pick_for_hole", { n: s.i + 1 })
      : s.i < 3 ? L("pick_flop", { n: s.i + 1 }) : L(s.i === 3 ? "pick_turn" : "pick_river");
    const taken = used(cur);
    const focusRank = lab.rank || "A";
    $("bl-ranks").innerHTML = RANKS.split("").map((r) => {
      const on = lab.rank === r;
      return `<button type="button" class="bl-rk${on ? " on" : ""}" data-r="${r}" aria-pressed="${on}"
        tabindex="${r === focusRank ? 0 : -1}" aria-label="${esc(L("r_" + r))}">${r === "T" ? "10" : r}</button>`;
    }).join("");
    const firstFree = SUITS.split("").find((x) => lab.rank && !taken.has(lab.rank + x)) || "s";
    const focusSuit = cur && lab.rank === cur[0] ? cur[1] : firstFree;
    $("bl-suits").innerHTML = SUITS.split("").map((x) => {
      const c = lab.rank ? lab.rank + x : null;
      const dead = !lab.rank || taken.has(c);
      const on = cur && c === cur;
      const label = !lab.rank ? L("s_" + x) + ", " + L("pick_rank_first")
        : cardName(lab.lang, c) + (taken.has(c) ? ", " + L("pick_used") : "");
      return `<button type="button" class="bl-su bl-c${x}${on ? " on" : ""}" data-s="${x}" aria-pressed="${!!on}"
        aria-disabled="${dead}" tabindex="${x === focusSuit ? 0 : -1}" aria-label="${esc(label)}">
        <span aria-hidden="true">${SUIT_SYM[x]}</span><span class="bl-su-name" aria-hidden="true">${esc(L("s_" + x))}</span></button>`;
    }).join("");
    $("bl-suit-hint").textContent = lab.rank ? "" : "(" + L("pick_rank_first") + ")";
    const rm = $("bl-pick-remove");
    rm.hidden = !(s.g === "board" && cur);
    document.querySelectorAll("#bl-ranks .bl-rk").forEach((b) => {
      b.onclick = () => {
        lab.rank = b.dataset.r;
        renderPicker();
        const next = document.querySelector("#bl-suits .bl-su[tabindex='0']");
        if (next) next.focus();
      };
    });
    document.querySelectorAll("#bl-suits .bl-su").forEach((b) => {
      b.onclick = () => {
        if (b.getAttribute("aria-disabled") === "true") return;
        place(lab.rank + b.dataset.s);
      };
    });
  }

  /* arrow keys move within the rank grid and the suit row (roving tabindex) */
  function gridKeys(e) {
    const grp = e.target.closest("#bl-ranks, #bl-suits");
    if (!grp) return;
    const items = Array.from(grp.querySelectorAll("button"));
    const i = items.indexOf(e.target);
    if (i < 0) return;
    let j = null;
    const rect = (el) => el.getBoundingClientRect();
    if (e.key === "ArrowRight") j = Math.min(items.length - 1, i + 1);
    else if (e.key === "ArrowLeft") j = Math.max(0, i - 1);
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = items.length - 1;
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const me = rect(e.target);
      const down = e.key === "ArrowDown";
      let best = null, bestD = Infinity;
      items.forEach((el, k) => {
        const r = rect(el);
        if (down ? r.top <= me.top + 2 : r.top >= me.top - 2) return;
        const d = Math.abs(r.top - me.top) * 1000 + Math.abs(r.left - me.left);
        if (d < bestD) { bestD = d; best = k; }
      });
      if (best == null) return;
      j = best;
    } else return;
    e.preventDefault();
    items.forEach((el, k) => el.setAttribute("tabindex", k === j ? "0" : "-1"));
    items[j].focus();
  }

  function announce(s) {
    const a = $("bl-announce");
    if (!a) return;
    a.textContent = "";
    setTimeout(() => { a.textContent = s; }, 30);
  }

  function place(c) {
    const s = lab.slot;
    if (!s) return;
    if (s.g === "hole") lab.cards[s.i] = c;
    else lab.board[s.i] = c;
    lab.board = lab.board.filter(Boolean);
    if (s.g === "board") lab.boardMemory = lab.board.slice();
    announce(L("pick_selected", { card: cardName(lab.lang, c) }));
    // the next empty slot of the same kind, or done
    let next = null;
    if (s.g === "hole") {
      if (!lab.cards[1 - s.i]) next = { g: "hole", i: 1 - s.i };
    } else if (lab.board.length < lab.boardWant) {
      next = { g: "board", i: lab.board.length };
    }
    if (next) { pickerOpen(next, true); return; }
    pickerClose(false);
    renderAll();
    ask();
    focusAnswer();
  }

  function removeCard() {
    const s = lab.slot;
    if (!s || s.g !== "board") return;
    lab.board.splice(s.i, 1);
    lab.boardMemory = lab.board.slice();
    pickerClose(false);
    renderAll();
    ask();
  }

  function typed() {
    const s = lab.slot;
    const box = $("bl-typed"), err = $("bl-typed-err");
    const p = parseCards(box.value);
    let msg = "";
    if (p.bad) msg = L("bad_card", { tok: p.bad });
    else if (p.dup) msg = L("bad_dup", { card: p.dup });
    else if (s.g === "hole" && p.cards.length !== 2) msg = L("bad_two");
    else if (s.g === "board" && p.cards.length > 5) msg = L("bad_board");
    else {
      const other = s.g === "hole" ? lab.board : lab.cards;
      const clash = p.cards.find((c) => other.indexOf(c) >= 0);
      if (clash) msg = L("bad_dup", { card: clash });
    }
    if (msg) { err.textContent = msg; box.setAttribute("aria-invalid", "true"); box.focus(); return; }
    box.removeAttribute("aria-invalid");
    err.textContent = "";
    if (s.g === "hole") { leaveDemo(); lab.cards = p.cards; }
    else { lab.board = p.cards; lab.boardMemory = p.cards.slice(); }
    pickerClose(false);
    renderAll();
    ask();
    focusAnswer();
  }

  /* ---------------- the hand so far ---------------- */

  function whoLabel(seat) { return seat === lab.seat ? L("who_bot") : L("who_opp"); }

  function actWords(a) {
    const m = { kind: a.kind, to: a.to, amt: a.amt, limp: a.limp };
    return whoLabel(a.seat) + " " + moveWords(lab.lang, m, null);
  }

  function renderHistory() {
    const sec = $("bl-hist-sec"), ol = $("bl-hist");
    if (!lab.actions.length) { sec.hidden = true; ol.innerHTML = ""; return; }
    sec.hidden = false;
    const st = streetsOf(lab.actions);
    const chip = (a, i) => {
      const words = actWords(a);
      const last = i === lab.actions.length - 1;
      return `<button type="button" class="bl-chip${last ? " now" : ""}" data-n="${i + 1}"
        ${last ? 'aria-current="step"' : ""} aria-label="${esc(last ? L("hist_now", { what: words }) : L("hist_back", { what: words }))}">${esc(words)}</button>`;
    };
    // one row per street: the street's name and cards, then its moves
    const rows = [[]];
    lab.actions.forEach((a, i) => {
      while (rows.length <= st.of[i]) rows.push([]);
      rows[st.of[i]].push(chip(a, i));
    });
    const upto = Math.min(3, st.now);
    while (rows.length <= upto) rows.push([]);
    let h = "";
    rows.forEach((chips, k) => {
      const cards = k === 0 ? [] : k === 1 ? lab.board.slice(0, 3) : lab.board.slice(k + 1, k + 2);
      if (k > 0 && !cards.length && !chips.length) return;
      const head = k === 0
        ? `<button type="button" class="bl-chip bl-chip-start" data-n="0" aria-label="${esc(L("hist_back_start"))}">${esc(L("hist_start"))}</button>`
        : `<span class="bl-street">${esc(L("st_" + STREETS[k]))} ${cards.map((c) => `<span class="bl-mini bl-c${c[1]}" role="img" aria-label="${esc(cardName(lab.lang, c))}">${esc(cardText(c))}</span>`).join(" ")}</span>`;
      h += `<li class="bl-hrow">${head}${chips.join("")}</li>`;
    });
    ol.innerHTML = h;
    ol.querySelectorAll(".bl-chip").forEach((b) => {
      b.onclick = () => {
        const n = +b.dataset.n;
        if (n === lab.actions.length) return;
        lab.actions = lab.actions.slice(0, n);
        lab.err = null;
        lab.hold = true;
        renderAll();
        ask();
        focusAnswer();
      };
    });
  }

  /* ---------------- the answer ---------------- */

  function focusAnswer() {
    // keep keyboard users where the new content is
    const a = $("bl-answer");
    if (a) a.focus({ preventScroll: false });
  }

  function barRows(mix, street, clickable, played) {
    const rows = clickable ? mainRows(mix) : (mix || []).map((m, i) => ({ m, i, p: Math.round((m.p || 0) * 1000) / 10 }))
      .sort((a, b) => b.m.p - a.m.p);
    return rows.map((r) => {
      const what = moveWords(lab.lang, mixMove(r.m, street), street);
      const pct = clickable ? r.p : r.p;
      const inner = `<span class="bl-rw">${esc(what)}</span>
        <span class="bl-bw" aria-hidden="true"><span class="bl-bar" style="width:${Math.max(0, Math.min(100, pct))}%"></span></span>
        <span class="bl-pc">${pct}%</span>`;
      if (!clickable) return `<div class="bl-row static">${inner}</div>`;
      return `<button type="button" class="bl-row" data-i="${r.i}"${played ? ' data-pl="1"' : ""} aria-label="${esc(L("ans_row", { what, p: pct }))}">${inner}</button>`;
    }).join("");
  }

  /* the pill that says the answer is the 100bb strategy at another depth */
  function approxTag(s) {
    if (!s || s.trained_stack !== false) return "";
    return `<p class="bl-tag bl-approx">${esc(L("tag_approx", { n: num(s.strategy_stack != null ? s.strategy_stack : 100), x: num(s.stack_eff) }))}</p>`;
  }

  /* the bot's auto-played decision, while the hand still stands on it */
  function playedNow() {
    const p = lab.played;
    if (!p || lab.actions.length !== p.n) return null;
    const a = lab.actions[p.n - 1];
    if (!a || a.seat !== p.seat) return null;
    return p;
  }

  /* the move behind a mix row, as an action for the hand */
  function rowAction(m, seat, street) {
    const a = { seat, kind: m.kind };
    if (m.kind === "bet" || m.kind === "raise" || m.kind === "allin") a.to = m.to;
    if (m.kind === "call") { const mm = mixMove(m, street); a.amt = mm.amt; a.limp = mm.limp; }
    return a;
  }

  function renderAnswer() {
    const out = $("bl-out");
    const status = $("bl-status");
    const j = lab.last;
    let h = "";
    let say = "";
    if (lab.cards.filter(Boolean).length < 2) {
      say = L("need_cards");
      h = lab.pad ? "" : `<p class="bl-say">${esc(say)}</p>`;   // the prompt and the pad already ask
    } else if (!j) {
      h = "";
    } else {
      const s = j.spot;
      if (s.finished) {
        const lastA = lab.actions[lab.actions.length - 1];
        if (lastA && lastA.kind === "fold") {
          const win = lastA.seat === "SB" ? "BB" : "SB";
          say = L("over_fold", { seat: whoLabel(lastA.seat) + " (" + lastA.seat + ")", win: whoLabel(win) + " (" + win + ")" });
        } else if (lab.actions.some((a) => a.kind === "allin")) {
          say = L("over_allin");
        } else {
          say = L("over_show");
        }
        h = `<p class="bl-say">${esc(say)}</p><button type="button" class="bl-big" id="bl-again">${esc(L("again"))}</button>`;
      } else if (s.board_needed > 0) {
        say = L(s.street === "flop" ? "need_flop" : s.street === "turn" ? "need_turn" : "need_river");
        h = lab.pad ? "" : `<p class="bl-say">${esc(say)}</p>`;
      } else if (j.decision) {
        const d = j.decision;
        say = answerSentence(lab.lang, d, s.street);
        const tg = tagOf(d);
        const dm = mainRows(d.mix).length > 1 ? drawMove() : null;
        h = `<p class="bl-tag${tg.solved ? " solved" : ""}">${esc(L(tg.key))}</p>${approxTag(s)}
          <p class="bl-say bl-sentence">${sayHTML(say)}</p>` +
          (dm ? `<button type="button" class="bl-big bl-draw" id="bl-draw">${esc(L("play_draw", { what: dm.words }))}</button>` : "") +
          `<p class="bl-hint" id="bl-hint">${esc(L(mainRows(d.mix).length === 1 ? "ans_hint1" : "ans_hint"))}</p>
          <div class="bl-rows" role="group" aria-labelledby="bl-hint">${barRows(d.mix, s.street, true)}</div>`;
      } else {
        say = L("opp_h", { seat: s.to_act });
        // with the keypad up the opponent's moves are its keys
        h = lab.pad ? "" : `<p class="bl-say">${esc(say)}</p>` + movesHTML(s);
      }
    }
    // the bot's own move was played for it: its mix stays on screen, and a
    // different row replaces the move (the table may have gone another way)
    const pl = playedNow();
    if (pl && !lab.err && !(j && j.decision && j.spot && !j.spot.finished && !(j.spot.board_needed > 0))) {
      const tg = tagOf(pl.decision);
      h = `<p class="bl-tag${tg.solved ? " solved" : ""}">${esc(L(tg.key))}</p>${approxTag(pl.spot)}
        <p class="bl-say bl-sentence">${sayHTML(answerSentence(lab.lang, pl.decision, pl.street))}</p>
        <p class="bl-hint" id="bl-played">${esc(L("played_h", { what: pl.words }))}</p>
        <div class="bl-rows bl-played" role="group" aria-labelledby="bl-played">${barRows(pl.decision.mix, pl.street, true, true)}</div>` +
        (h ? `<div class="bl-now">${h}</div>` : "");
    }
    if (lab.err) {
      // the last answer belongs to a different spot now: show only the problem
      say = "";
      h = `<p class="bl-say bl-err" id="bl-err-text">${esc(lab.err.text)}</p>`;
      if (lab.err.detail) h += `<p class="bl-note">${esc(L("det_rule", { msg: lab.err.detail }))}</p>`;
      if (lab.err.retryBtn) {
        const left = lab.err.until ? Math.ceil((lab.err.until - Date.now()) / 1000) : 0;
        h += `<div class="bl-moves">`;
        if (lab.actions.length) h += `<button type="button" class="bl-move" id="bl-back1">${esc(L("back_one"))}</button>`;
        h += `<button type="button" class="bl-move" id="bl-retry"${left > 0 ? " disabled" : ""}>${esc(left > 0 ? L("retry_in", { s: left }) : L("retry"))}</button></div>`;
      }
    }
    out.innerHTML = h;
    $("bl-answer").classList.toggle("empty", !h.trim());   // no blank block when the pad has it all
    // the sentence is what a screen reader hears after each change
    if (status.dataset.said !== say + "|" + (lab.err ? lab.err.text : "")) {
      status.dataset.said = say + "|" + (lab.err ? lab.err.text : "");
      status.textContent = (say ? say + " " : "") + (lab.err ? lab.err.text : "");
    }
    wireAnswer();
  }

  /* the sentence with each "move 42%" kept on one line */
  function sayHTML(say) {
    return esc(say).replace(/ (\d+%)/g, "\u00a0$1").replace(/all-in/g, "all\u2011in");
  }

  function movesHTML(s) {
    const lm = legalMoves(s);
    let h = `<div class="bl-moves">` + lm.basic.map((m, k) => {
      const lab2 = m.kind === "fold" ? L("m_fold") : m.kind === "check" ? L("m_check") : L("m_call", { x: num(m.amt) });
      return `<button type="button" class="bl-move m-${m.kind}" data-basic="${k}">${esc(lab2)}</button>`;
    }).join("") + `</div>`;
    if (lm.sizes.length) {
      const head = L(lm.verb === "bet" ? "m_bet_h" : "m_raise_h");
      h += `<div class="bl-sizes" role="group" aria-labelledby="bl-sizes-h"><p class="bl-lbl" id="bl-sizes-h">${esc(head)}</p><div class="bl-chips">` +
        lm.sizes.map((m, k) => {
          const top = m.tag === "allin" ? L("m_allin") : num(m.to) + "bb";
          const sub = m.tag === "allin" ? num(m.to) + "bb" : m.tag === "x" ? L("m_x", { x: num(m.x) })
            : m.tag === "bb" ? "" : L(m.tag === "third" ? "m_third" : m.tag === "half" ? "m_half" : "m_pot");
          const aria = m.tag === "allin" ? L("m_allin") + " " + num(m.to) + "bb" : head + " " + num(m.to) + "bb" + (sub ? ", " + sub : "");
          return `<button type="button" class="bl-size" data-size="${k}" aria-label="${esc(aria)}"><b>${esc(top)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</button>`;
        }).join("") + `</div>
        <form class="bl-other" id="bl-other" novalidate>
          <label for="bl-other-in">${esc(L("m_other"))}</label>
          <div class="bl-other-row"><input id="bl-other-in" type="text" inputmode="decimal"
            aria-describedby="bl-other-err" autocomplete="off">
          <button type="submit" class="bl-small">${esc(L(lm.verb === "bet" ? "m_other_go_bet" : "m_other_go_raise"))}</button></div>
          <p class="bl-err" id="bl-other-err" aria-live="polite"></p>
        </form></div>`;
    }
    return h;
  }

  function wireAnswer() {
    const out = $("bl-out");
    const j = lab.last;
    const again = $("bl-again");
    if (again) again.onclick = () => { lab.actions = []; renderAll(); ask(); focusAnswer(); };
    const dr = $("bl-draw");
    if (dr) dr.onclick = () => { const dm = drawMove(); if (dm) play(dm.a); };
    const rt = $("bl-retry");
    if (rt) rt.onclick = () => ask();
    const b1 = $("bl-back1");
    if (b1) b1.onclick = () => { lab.actions.pop(); lab.err = null; lab.hold = true; renderAll(); ask(); focusAnswer(); };
    const pl = playedNow();
    out.querySelectorAll(".bl-row[data-pl]").forEach((b) => {
      b.onclick = () => {
        if (!pl || lab.busy) return;
        const m = pl.decision.mix[+b.dataset.i];
        const a = rowAction(m, pl.seat, pl.street);
        lab.actions = lab.actions.slice(0, pl.n - 1);
        lab.played = Object.assign({}, pl, { a, words: moveWords(lab.lang, mixMove(m, pl.street), pl.street) });
        play(a);
      };
    });
    if (!j || !j.spot) return;
    const s = j.spot;
    out.querySelectorAll(".bl-row[data-i]:not([data-pl])").forEach((b) => {
      b.onclick = () => play(rowAction(j.decision.mix[+b.dataset.i], s.to_act, s.street));
    });
    const lm = legalMoves(s);
    out.querySelectorAll(".bl-move").forEach((b) => {
      b.onclick = () => {
        const m = lm.basic[+b.dataset.basic];
        play({ seat: s.to_act, kind: m.kind, amt: m.amt, limp: m.kind === "call" && s.street === "preflop" && m.amt === 0.5 });
      };
    });
    out.querySelectorAll(".bl-size").forEach((b) => {
      b.onclick = () => {
        const m = lm.sizes[+b.dataset.size];
        play({ seat: s.to_act, kind: m.kind, to: m.to });
      };
    });
    const f = $("bl-other");
    if (f) f.onsubmit = (e) => {
      e.preventDefault();
      const inp = $("bl-other-in"), err = $("bl-other-err");
      const x = parseFloat(String(inp.value).replace(",", "."));
      if (isNaN(x) || x < lm.min - 1e-9 || x > lm.max + 1e-9) {
        err.textContent = L("m_range", { lo: num(lm.min), hi: num(lm.max) });
        inp.setAttribute("aria-invalid", "true");
        inp.focus();
        return;
      }
      const to = Math.round(x * 100) / 100;
      play(to >= lm.max - 1e-9 ? { seat: s.to_act, kind: "allin", to: lm.max } : { seat: s.to_act, kind: lm.verb, to });
    };
  }

  function play(a) {
    // a move from an answer that is being replaced would land on the wrong spot
    if (lab.busy) return;
    if (!lab.quietBusy) lab.undoReset = null;
    lab.actions.push(a);
    renderAll();
    ask();
    // the next key goes in the box, whatever was clicked
    const box = $("bl-line");
    if (box && (lab.pad || document.activeElement === box)) box.focus({ preventScroll: true });
    else focusAnswer();
  }

  function renderDetails() {
    const body = $("bl-details-body");
    // with auto-play on, the bot's move is played at once and the next
    // answer (the opponent's spot, no decision) replaces lab.last: the
    // details must describe the decision on screen, which is lab.played
    // (audit 2026-09-26: the panel showed no reason, no mix and the wrong pot)
    const j = lab.played && lab.played.decision
      ? { spot: lab.played.spot, decision: lab.played.decision }
      : lab.last;
    let h = "";
    if (j && j.spot) {
      const s = j.spot;
      h = `<p>${esc(L("det_spot", { street: L("st_" + s.street), pot: num(s.pot), sb: num(s.stacks.SB), bb: num(s.stacks.BB) }))}</p>`;
      const d = j.decision;
      if (d && !s.finished && !(s.board_needed > 0)) {
        if (d.source === "live" && d.live) {
          h += `<p>${esc(L("det_live", { iters: d.live.iters, ms: num(d.live.ms), expl: d.live.expl_pct != null ? num(d.live.expl_pct) : "?" }))}</p>`;
        } else if (d.source === "solver" && d.solver) {
          const ln = I18N.en["line_" + d.solver.line] ? L("line_" + d.solver.line) : d.solver.line;
          h += `<p>${esc(L("det_solved", { line: ln }))}</p>`;
          if (d.solver.node) h += `<p class="bl-note">${esc(L("det_frame", { board: d.solver.board, node: d.solver.node }))}</p>`;
        } else if (d.solver_why_not) {
          h += `<p>${esc(L("det_trained", { why: d.solver_why_not }))}</p>`;
        } else {
          h += `<p>${esc(L("det_trained_plain"))}</p>`;
        }
        h += `<p class="bl-lbl">${esc(L("det_all"))}</p><div class="bl-rows">${barRows(d.mix, s.street, false)}</div>`;
        if ((d.source === "solver" || d.source === "live") && d.blueprint) {
          h += `<p class="bl-lbl">${esc(L("det_bp"))}</p>`;
          h += d.blueprint.known === false ? `<p class="bl-note">${esc(L("det_bp_unknown"))}</p>`
            : `<div class="bl-rows">${barRows(d.blueprint.mix, s.street, false)}</div>`;
        }
        if (d.chosen_action) h += `<p class="bl-note">${esc(L("det_draw", { what: moveWords(lab.lang, mixMove(d.chosen_action, s.street), s.street) }))}</p>`;
        const tr = (d.translation || []).filter((x) => !x.on_menu);
        if (tr.length) {
          h += `<p class="bl-lbl">${esc(L("det_trans_h"))}</p><ul class="bl-trans">` + tr.map((x) =>
            `<li>${esc(L("det_trans", { n: x.n, seat: x.seat, real: x.real, frac: x.pot_frac, as: x.read_as }))}</li>`).join("") + `</ul>`;
        }
      }
    }
    h += `<p class="bl-note">${esc(L("det_note"))}</p>`;
    body.innerHTML = h;
  }

  /* ---------------- who is using the lab (the owner's monitor) ---------------- */

  function agoWords(lang, secs) {
    const m = Math.max(1, Math.round(secs / 60));
    if (m < 60) return t(lang, "use_ago_m", { n: m });
    const h = Math.round(m / 60);
    if (h < 48) return t(lang, "use_ago_h", { n: h });
    return t(lang, "use_ago_d", { n: Math.round(h / 24) });
  }

  /* the usage answer as sentences: one per code, verdict first, then why */
  function usageLines(lang, u) {
    if (!u || !u.codes || !u.codes.length) return [t(lang, "use_none", { days: (u && u.days) || 7 })];
    const out = [t(lang, "use_total", { n: u.total, days: u.days })];
    for (const a of u.codes) {
      const why = (a.signals || []).map((k) => t(lang, "use_s_" + k)).join("; ");
      out.push({
        verdict: a.verdict,
        head: t(lang, "use_v_" + (a.verdict || "quiet")) + (why ? " " + why + "." : ""),
        row: t(lang, "use_row", {
          code: a.code, note: (a.note ? " (" + a.note + ")" : "") + (a.active === false ? t(lang, "use_off") : ""),
          n: a.n, dev: a.devices || 0, ip: a.addresses || 0, peak: a.peak_per_min || 0,
          gap: a.median_gap_s == null ? "?" : a.median_gap_s, ago: agoWords(lang, Math.max(0, (u.now || 0) - (a.last || 0))),
        }),
      });
    }
    return out;
  }

  function renderUsageBox() {
    const box = $("bl-usage");
    if (!box) return;
    box.hidden = !lab.owner;
    if (!lab.owner) return;
    if (!box.dataset.wired) {
      box.dataset.wired = "1";
      box.addEventListener("toggle", () => { if (box.open) loadUsage(); });
    }
  }

  async function loadUsage() {
    const body = $("bl-usage-body");
    const days = 7;
    body.textContent = L("use_load", { days });
    let u = null, http = 0;
    try {
      const r = await fetch("/api/botlab/usage?days=" + days);
      http = r.status;
      if (r.ok) u = await r.json();
    } catch (e) { /* offline */ }
    if (!u) { body.textContent = L("use_err", { n: http || "offline" }); return; }
    const lines = usageLines(lab.lang, u);
    body.innerHTML = lines.map((x) => typeof x === "string" ? `<p class="bl-note">${esc(x)}</p>`
      : `<div class="bl-use bl-use-${esc(x.verdict)}"><b>${esc(x.head)}</b><div class="bl-note">${esc(x.row)}</div></div>`).join("");
  }

  function renderSeat() {
    for (const s of ["SB", "BB"]) {
      const b = $("bl-seat-" + s);
      b.setAttribute("aria-pressed", String(lab.seat === s));
    }
  }

  function renderStacks() {
    const inp = $("bl-eff");
    if (inp && document.activeElement !== inp) inp.value = num(lab.eff);
  }

  function setEff(x) {
    lab.eff = Math.round(x * 100) / 100;
    storeEff();
    $("bl-stacks-err").textContent = "";
  }

  function stacksChanged() {
    const x = parseFloat(String($("bl-eff").value).replace(",", "."));
    if (!stackOk(x)) { $("bl-stacks-err").textContent = L("stacks_bad"); return; }
    setEff(x);
    restartHand();
  }

  /* the stacks are the hand's starting condition: a change starts it over
     (cards and board kept), so no earlier decision stands on old chips */
  function restartHand() {
    lab.actions = [];
    lab.played = null;
    lab.hold = false;
    lab.err = null;
    renderAll();
    ask();
  }

  function renderAll() {
    renderStacks();
    renderAction();
    renderSeat();
    renderCards();
    if (lab.slot) renderPicker();
    renderHistory();
    renderAnswer();
    renderDetails();
    renderPrompt();
  }

  /* ---------------- the action banner ----------------
     The one thing that matters at the table: what the bot does, as big as
     the column allows, with the cards it was asked about beside it so a
     misread card shows at a glance. Its data-* attributes carry the same
     move for a program reading the page. It shows a move only while that
     move is the latest thing in the hand; the moment anything else is
     asked or sent it greys out, so an old move never looks current. */

  function actionState() {
    if (lab.entry === "hero") return { state: "wait", text: L("act_wait_hero") };
    if (lab.entry === "stack") return { state: "wait", text: L("act_wait_stack") };
    if (lab.err) return { state: "err", text: lab.err.text };
    if (lab.cards.filter(Boolean).length < 2) return { state: "wait", text: L("act_wait_cards") };
    const j = lab.last;
    const pl = playedNow();
    if (pl) return { state: "act", a: pl.a, street: pl.street, decision: pl.decision, spot: pl.spot, auto: true, now: j && j.spot };
    if (!j || !j.spot) return { state: "wait", text: "" };
    const s = j.spot;
    if (s.finished) return { state: "over", text: L("act_over") };
    if (s.board_needed > 0) return { state: "wait", text: L("act_wait_" + s.street) };
    if (j.decision) {
      const dm = drawMove();
      if (dm) return { state: "act", a: dm.a, street: s.street, decision: j.decision, spot: s, auto: false };
    }
    return { state: "wait", text: L("act_wait_opp", { seat: s.to_act }) };
  }

  /* what follows the bot's move, in a word: the next street, or the opponent */
  function afterWords(now) {
    if (!now) return "";
    if (now.finished) return L("act_over");
    if (now.board_needed > 0) return L("act_wait_" + now.street);
    if (now.to_act && now.to_act !== lab.seat) return L("act_wait_opp", { seat: now.to_act });
    return "";
  }

  function actCards(cards, cls) {
    return cards.filter(Boolean).map((c) => `<span class="bl-acard bl-c${c[1]}${cls ? " " + cls : ""}" role="img" aria-label="${esc(cardName(lab.lang, c))}">${esc(c[0] === "T" ? "10" : c[0])}<span aria-hidden="true">${SUIT_SYM[c[1]]}</span></span>`).join("");
  }

  function renderAction() {
    const el = $("bl-act");
    if (!el) return;
    const st = actionState();
    const j = lab.last;
    const spot = st.spot || (j && j.spot);
    // the context: seat, the hero's cards, the board, pot and depth
    let ctx = `<span class="bl-aseat">${esc(lab.seat)}</span>` + actCards(lab.cards, "hero");
    if (lab.board.length) ctx += `<span class="bl-asep" aria-hidden="true"></span>` + actCards(lab.board, "");
    ctx += `<span class="bl-ameta">`;
    if (spot && spot.pot != null && !spot.finished) ctx += `<span>${esc(L("act_pot", { x: num(spot.pot) }))}</span>`;
    ctx += `<span>${esc(L("act_eff", { x: num(lab.eff) }))}</span></span>`;
    let main = "", sub = "", aria = "";
    el.dataset.state = st.state;
    delete el.dataset.kind; delete el.dataset.to;
    if (st.state === "act") {
      const a = st.a;
      const k = a.kind;
      const amt = k === "call" ? a.amt : k === "check" || k === "fold" ? null : a.to;
      el.dataset.kind = k;
      if (amt != null) el.dataset.to = num(amt);
      const verb = L("act_" + (a.limp ? "limp" : k));
      main = `<span class="bl-averb">${esc(verb)}</span>` + (amt != null ? `<span class="bl-aamt">${esc(num(amt))}<small>bb</small></span>` : "");
      // a bet's share of the pot, when it has a plain name
      const m = (st.decision.mix || []).find((x) => x.kind === k && (x.to == null || a.to == null || Math.abs(x.to - a.to) < 1e-6));
      const frac = k === "bet" && st.street !== "preflop" && m && m.pot_frac != null ? fracLabel(lab.lang, m.pot_frac) : "";
      aria = L("act_label", { what: moveWords(lab.lang, mixMove(Object.assign({}, m || {}, { kind: k, to: a.to }), st.street), st.street) });
      const rows = mainRows(st.decision.mix);
      const tg = tagOf(st.decision);
      const tag = `<span class="bl-atag${tg.solved ? " solved" : ""}">${esc(L(tg.key))}</span>`;
      const approx = st.spot && st.spot.trained_stack === false ? `<span class="bl-atag bl-approx">${esc(L("tag_approx", { n: num(st.spot.strategy_stack != null ? st.spot.strategy_stack : 100), x: num(st.spot.stack_eff) }))}</span>` : "";
      let mix = "";
      if (rows.length > 1) {
        const parts = rows.map((r) => {
          const mm = mixMove(r.m, st.street);
          const me = r.m.kind === k && (a.to == null || r.m.to == null || Math.abs(r.m.to - a.to) < 1e-6);
          return `<span class="${me ? "me" : ""}">${esc(sentenceWords(lab.lang, mm, st.street))} ${r.p}%</span>`;
        }).join(" · ");
        const bar = rows.map((r) => `<i class="k-${esc(r.m.kind)}" style="width:${Math.max(1, r.p)}%"></i>`).join("");
        mix = `<div class="bl-amixbar" aria-hidden="true">${bar}</div><p class="bl-amix">${parts}</p>`;
      }
      const then = st.auto ? afterWords(st.now) : "";
      sub = (frac ? `<p class="bl-afrac">${esc(frac)}</p>` : "") + mix +
        `<p class="bl-anext">${tag}${approx}${!st.auto ? `<b>${esc(L("act_enter"))}</b>` : then ? `<span>${esc(L("act_then", { what: then }))}</span>` : ""}</p>`;
    } else if (st.state === "over") {
      main = `<span class="bl-await">${esc(st.text)}</span>`;
      sub = `<p class="bl-anext"><span>${esc(L("act_over_hint"))}</span></p>`;
    } else {
      main = `<span class="bl-await">${esc(st.text || "")}</span>`;
    }
    el.innerHTML = `<div class="bl-actx">${ctx}</div><div class="bl-amain"${aria ? ` aria-label="${esc(aria)}"` : ""}>${main}</div>${sub}`;
    el.classList.toggle("busy", !!lab.busy && !lab.quietBusy);
  }

  /* ---------------- the typed line ---------------- */

  /* the move the bot takes this time: the server's draw, else its top choice */
  function drawMove() {
    const j = lab.last;
    if (!j || !j.decision || !j.spot || j.spot.finished || j.spot.board_needed > 0) return null;
    const d = j.decision;
    const m = d.chosen_action || (mainRows(d.mix)[0] || {}).m;
    if (!m) return null;
    const mm = mixMove(m, j.spot.street);
    const a = { seat: j.spot.to_act, kind: m.kind };
    if (m.kind === "bet" || m.kind === "raise" || m.kind === "allin") a.to = m.to;
    if (m.kind === "call") { a.amt = mm.amt; a.limp = mm.limp; }
    return { a, words: moveWords(lab.lang, mm, j.spot.street) };
  }

  /* what the box wants next, from the hand as it stands */
  function promptText() {
    const other = lab.seat === "SB" ? "BB" : "SB";
    if (lab.entry === "hero") return L("p_hero");
    if (lab.entry === "stack") return L("p_stack", { x: num(lab.eff) });
    if (lab.cards.filter(Boolean).length < 2) return L("p_cards", { seat: lab.seat, eff: num(lab.eff) });
    if (lab.err) return lab.err.text;
    const j = lab.last;
    if (!j || !j.spot) return "";
    const s = j.spot;
    const pl = playedNow();
    const pre = pl ? L("p_played", { what: pl.words }) + " " : "";
    if (s.finished) return pre + L("p_over", { seat: other });
    if (s.board_needed > 0) return pre + L(s.street === "flop" ? "p_flop" : s.street === "turn" ? "p_turn" : "p_river");
    const dm = drawMove();
    if (dm) return L("p_bot", { what: dm.words });
    const lm = legalMoves(s);
    if (lab.pad) return pre + L("p_opp_short", { seat: s.to_act });   // the keys say what is legal
    if (lm.min == null) return pre + L("p_opp_plain", { seat: s.to_act });
    const tc = Number(s.to_call || 0);
    return pre + (tc > 0
      ? L("p_opp_facing", { seat: s.to_act, x: num(tc), lo: num(lm.min), hi: num(lm.max) })
      : L("p_opp_free", { seat: s.to_act, lo: num(lm.min), hi: num(lm.max) }));
  }

  /* ---------------- the keypad ---------------- */

  /* what the pad is for right now */
  function padMode() {
    if (lab.entry === "hero") return "hole";
    if (lab.entry === "stack") return "none";
    if (lab.cards.filter(Boolean).length < 2) return "hole";
    const j = lab.last;
    if (!j || !j.spot || lab.err) return "none";
    const s = j.spot;
    if (s.finished) return "over";
    if (s.board_needed > 0) return "board";
    if (j.decision) return "bot";
    return "opp";
  }

  /* cards the box still needs before it can be sent */
  function needCount(mode) {
    if (lab.entry) return 0;       // Enter sends
    if (mode === "hole") return 2 - lab.cards.filter(Boolean).length;
    if (mode === "board") return lab.last.spot.board_needed;
    return 0;
  }

  function renderPad() {
    const el = $("bl-pad");
    if (!el) return;
    const tp = $("bl-tg-pad"), ta = $("bl-tg-auto");
    if (tp) tp.setAttribute("aria-pressed", String(lab.pad));
    if (ta) ta.setAttribute("aria-pressed", String(lab.auto));
    const box = $("bl-line");
    // with the pad up on a phone, the phone's own keyboard stays down
    if (box) box.setAttribute("inputmode", lab.pad && !lab.kb && touchy() ? "none" : "text");
    el.hidden = !lab.pad;
    if (!lab.pad) { el.innerHTML = ""; return; }
    const mode = padMode();
    const touch = touchy();
    // the hotkey on the key itself, for the keyboard beside the mouse
    const kbd = (ch) => (touch ? "" : `<kbd aria-hidden="true">${ch}</kbd>`);
    const key = (cls, data, label, aria, extra) =>
      `<button type="button" class="bl-key${cls ? " " + cls : ""}" ${data} aria-label="${esc(aria || label)}"${extra || ""}>${label}</button>`;
    let h = "";
    if (mode === "hole" || mode === "board") {
      const taken = lab.entry === "hero" ? new Set(lab.board) : used(null);
      const pend = parseCards((box.value || "").replace(/\s+/g, ""));
      (pend.cards || []).forEach((c) => taken.add(c));
      if (mode === "hole") h += `<div class="bl-krow">${key("bl-kseat", 'data-k="seat"', esc(L("key_seat", { seat: lab.seat })))}</div>`;
      h += `<div class="bl-ranks bl-kranks" role="group" aria-label="${esc(L("pick_rank"))}">` + RANKS.split("").map((r) =>
        `<button type="button" class="bl-rk${lab.padRank === r ? " on" : ""}" data-k="rank" data-r="${r}" aria-pressed="${lab.padRank === r}" aria-label="${esc(L("r_" + r))}">${r === "T" ? "10" : r}</button>`).join("") + `</div>`;
      h += `<div class="bl-suits bl-ksuits" role="group" aria-label="${esc(L("pick_suit"))}">` + SUITS.split("").map((x) => {
        const c = lab.padRank ? lab.padRank + x : null;
        const dead = !lab.padRank || taken.has(c);
        const label = !lab.padRank ? L("s_" + x) + ", " + L("pick_rank_first") : cardName(lab.lang, c) + (taken.has(c) ? ", " + L("pick_used") : "");
        return `<button type="button" class="bl-su bl-c${x}" data-k="suit" data-s="${x}" aria-disabled="${dead}" aria-label="${esc(label)}"><span aria-hidden="true">${SUIT_SYM[x]}</span></button>`;
      }).join("") + `</div>`;
      h += `<div class="bl-krow bl-kend">${key("bl-kdel", 'data-k="del"', "&#9003;", L("key_del"))}${key("bl-kok", 'data-k="ok"', esc(L("key_ok")))}</div>`;
    } else if (mode === "opp") {
      const lm = legalMoves(lab.last.spot);
      h += `<div class="bl-krow bl-kmoves">` + lm.basic.map((m) => {
        const tok = m.kind === "fold" ? "f" : "c";   // one key checks or calls
        const lab2 = m.kind === "fold" ? L("m_fold") : m.kind === "check" ? L("m_check") : L("m_call", { x: num(m.amt) });
        return key("m-" + m.kind, `data-k="tok" data-t="${tok}"`, esc(lab2) + kbd(tok.toUpperCase()), lab2);
      }).join("") + `</div>`;
      if (lm.sizes.length) {
        // every size is the street total the player's chips reach ("raise to 12")
        h += `<p class="bl-lbl bl-klbl">${esc(L(lm.verb === "bet" ? "m_bet_h" : "m_raise_h"))}</p>`;
        h += `<div class="bl-krow bl-ksizes">` + lm.sizes.map((m) => m.tag === "allin"
          ? key("bl-ksize", 'data-k="tok" data-t="a"', esc(L("m_allin")) + kbd("A"), L("m_allin"))
          : key("bl-ksize", `data-k="tok" data-t="${num(m.to)}"`, `<b>${num(m.to)}bb</b>` + (m.tag === "x" ? `<small>${esc(L("m_x", { x: num(m.x) }))}</small>` : m.tag === "bb" ? "" : `<small>${esc(L(m.tag === "third" ? "m_third" : m.tag === "half" ? "m_half" : "m_pot"))}</small>`), (L(lm.verb === "bet" ? "m_bet_h" : "m_raise_h")) + " " + num(m.to) + "bb")).join("") + `</div>`;
        if (lm.ladder && lm.ladder.length) {
          const marked = new Set(lm.sizes.filter((m) => m.tag !== "allin").map((m) => num(m.to)));
          h += `<div class="bl-krow bl-kladder" role="group" aria-label="${esc(L(lm.verb === "bet" ? "m_bet_h" : "m_raise_h"))}">` + lm.ladder.map((m) =>
            key("bl-kl" + (marked.has(num(m.to)) ? " marked" : ""), `data-k="tok" data-t="${num(m.to)}"`, num(m.to), L(lm.verb === "bet" ? "m_bet_h" : "m_raise_h") + " " + num(m.to) + "bb")).join("") + `</div>`;
        }
        // digits: on a phone; with a keyboard they are typed, then Enter
        if (touch) h += `<div class="bl-krow bl-kdigits">` + "1234567890.".split("").map((d) => key("bl-kd", `data-k="digit" data-d="${d}"`, d)).join("") +
          key("bl-kdel", 'data-k="del"', "&#9003;", L("key_del")) + key("bl-kok", 'data-k="ok"', esc(L("key_ok"))) + `</div>`;
      }
    } else if (mode === "bot") {
      const dm = drawMove();
      if (dm) h += `<div class="bl-krow">${key("bl-kdraw", 'data-k="draw"', esc(L("play_draw", { what: dm.words })) + kbd("Enter"), L("play_draw", { what: dm.words }))}</div>`;
    } else if (mode === "over") {
      h += `<div class="bl-krow">${key("bl-knext", 'data-k="next"', esc(L("next_hand")) + kbd("N"), L("next_hand"))}</div>`;
    }
    h += `<div class="bl-krow bl-kfoot">`;
    if (lab.actions.length || lab.board.length || lab.cards.length) h += key("bl-kundo", 'data-k="undo"', esc(L("back_one")) + kbd("U"), L("back_one"));
    if (touch) h += key("bl-kkb", 'data-k="kb"', esc(L("tg_kb")), null, ` aria-pressed="${lab.kb}"`);
    h += `</div>`;
    el.innerHTML = h;
    el.querySelectorAll("[data-k]").forEach((b) => { b.onclick = () => padTap(b); });
  }

  function padTap(b) {
    const k = b.dataset.k, box = $("bl-line");
    if (k !== "kb") box.focus({ preventScroll: true });
    if (k === "seat") { lab.seat = lab.seat === "SB" ? "BB" : "SB"; renderAll(); return; }
    if (k === "rank") { lab.padRank = b.dataset.r; renderPad(); return; }
    if (k === "undo") { box.value = "u"; lineSubmit(); return; }
    if (k === "suit") {
      if (b.getAttribute("aria-disabled") === "true") return;
      box.value = ((box.value || "").trim() + " " + lab.padRank + b.dataset.s).trim();
      lab.padRank = null;
      const mode = padMode();
      const have = (parseCards(box.value.replace(/\s+/g, "")).cards || []).length;
      const need = needCount(mode);
      if (need > 0 && have >= need) lineSubmit();   // the last card sends the lot
      else renderPad();
      return;
    }
    if (k === "digit") { box.value = (box.value || "") + b.dataset.d; return; }
    if (k === "del") {
      const v = (box.value || "").trimEnd();
      box.value = /[2-9tjqka][shdc]$/i.test(v) ? v.slice(0, -2).trimEnd() : v.slice(0, -1);
      lab.padRank = null;
      $("bl-line-err").textContent = "";
      renderPad();
      return;
    }
    if (k === "ok") { lineSubmit(); return; }
    if (k === "tok") { box.value = b.dataset.t; lineSubmit(); return; }
    if (k === "draw") { const dm = drawMove(); if (dm) play(dm.a); return; }
    if (k === "next") { nextHand(); return; }
    if (k === "kb") {
      lab.kb = !lab.kb;
      box.blur();
      box.setAttribute("inputmode", lab.kb ? "text" : "none");
      renderPad();
      if (lab.kb) box.focus();
    }
  }

  /* keys pressed anywhere in the lab land in the box: the mouse may have
     left focus on a button */
  function keyToBox(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.length !== 1 && e.key !== "Backspace") return;
    const el = document.activeElement;
    const box = $("bl-line");
    if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA") && el !== box) return;
    if (commandKey(e)) return;
    if (box && el !== box) box.focus({ preventScroll: true });
  }

  /* R, H and E act at once, whatever is in the box: R a new hand in the
     same seat, H the hero's cards next (then Enter), E the effective stack
     next (then Enter). No card or move uses r or e; h is a suit, so it is
     a command only where no rank stands before it */
  function commandKey(e) {
    const k = e.key.toLowerCase();
    if (k !== "r" && k !== "h" && k !== "e") return false;
    const box = $("bl-line");
    if (!box) return false;
    const v = box.value || "";
    if (k === "h" && lab.entry !== "stack" && /[2-9tjqka0]$/i.test(v)) return false;   // Ah: the suit
    e.preventDefault();
    if (k === "r") resetHand();
    else startEntry(k === "h" ? "hero" : "stack");
    return true;
  }

  /* after a click anywhere in the lab the keyboard is back in the box, so
     the next key needs no click. Not after a click in another box (the
     stacks, the code), and not for keyboard "clicks" (Enter on a focused
     button keeps focus there for screen readers) */
  function clickToBox(e) {
    if (!e.detail) return;
    const el = e.target;
    if (el.closest("input, textarea, select, #bl-lock")) return;
    const box = $("bl-line");
    if (!box) return;
    // this runs after the button's own handler (the listener sits on the
    // modal), so whatever that handler focused gives way to the box
    const a = document.activeElement;
    if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA") && a !== box) return;
    if ($("botlab-modal").classList.contains("hidden")) return;
    box.focus({ preventScroll: true });
  }

  function renderPrompt() {
    const p = $("bl-prompt");
    if (!p) return;
    if (lab.busy) return;                     // the last prompt stands until the answer is in
    p.textContent = promptText();
    renderPad();
    // the example in the box matches what is asked for
    const box = $("bl-line");
    const need = lab.last && lab.last.spot && !lab.last.spot.finished ? lab.last.spot.board_needed : 0;
    if (box) box.placeholder = lab.cards.filter(Boolean).length < 2 ? "AhKd" : need === 3 ? "Ks7h2c" : need > 0 ? "4d" : "";
  }

  /* R: a new hand in the same seat, from any state. What it cleared is
     kept aside: u straight after brings it back (R sits among the keys
     for cards and moves, so a slip must cost nothing) */
  function resetHand() {
    const had = lab.cards.filter(Boolean).length || lab.board.length || lab.actions.length;
    const snap = had ? { cards: lab.cards.slice(), board: lab.board.slice(), actions: lab.actions.slice(), seat: lab.seat } : lab.undoReset;
    nextHand(true);
    lab.undoReset = snap;
  }

  function nextHand(sameSeat) {
    lab.undoReset = null;
    lab.entry = null;
    if (sameSeat !== true) lab.seat = lab.seat === "SB" ? "BB" : "SB";
    lab.cards = [];
    lab.demo = false;
    lab.board = [];
    lab.boardMemory = [];
    lab.actions = [];
    lab.last = null;
    lab.err = null;
    lab.played = null;
    lab.hold = false;
    lab.padRank = null;
    pickerClose(false);
    const box = $("bl-line");
    if (box) { box.value = ""; $("bl-line-err").textContent = ""; }
    renderAll();
    if (box) box.focus();
  }

  function lineError(code, tok) {
    const err = $("bl-line-err"), box = $("bl-line");
    err.textContent = L(code, { tok: tok || "", card: tok || "" });
    box.setAttribute("aria-invalid", "true");
    box.focus();
    box.select();
  }

  function lineSubmit(e) {
    if (e) e.preventDefault();
    const box = $("bl-line"), err = $("bl-line-err");
    const text = (box.value || "").trim();
    box.removeAttribute("aria-invalid");
    err.textContent = "";
    if (lab.entry) { entrySubmit(text); return; }
    if (!text) {
      // an empty Enter does the obvious thing: plays the bot's draw, or
      // deals the next hand once this one is over
      if (lab.busy) return;
      const j = lab.last;
      if (j && j.spot && j.spot.finished) { nextHand(); return; }
      const dm = drawMove();
      if (dm) { play(dm.a); box.focus(); }
      return;
    }
    const nc = nextCards(text);
    if (nc) { newHandWith(nc); return; }
    // u straight after R (or a new hand from typed cards): the hand comes back
    if (/^(u|undo|back)$/i.test(text) && lab.undoReset) {
      const u = lab.undoReset;
      lab.undoReset = null;
      lab.seat = u.seat; lab.cards = u.cards; lab.board = u.board; lab.boardMemory = u.board.slice(); lab.actions = u.actions;
      lab.hold = true; lab.err = null;
      box.value = "";
      renderAll(); ask(); box.focus();
      return;
    }
    const tk = tokenize(text);
    if (tk.bad) { lineError("line_bad", tk.bad); return; }
    if (tk.dup) { lineError("bad_dup", tk.dup); return; }
    if (tk.nosize) { lineError("line_nosize", tk.nosize); return; }
    const r = applyTokens(lab, tk.tokens);
    if (r.code) { lineError(r.code, r.tok); return; }
    const s = r.state;
    if (tk.tokens.length === 1 && tk.tokens[0].t === "reset") { box.value = ""; resetHand(); return; }
    lab.undoReset = null;
    if (s.cards.join() !== lab.cards.join()) lab.demo = false;
    lab.seat = s.seat;
    lab.cards = s.cards;
    lab.board = s.board;
    lab.boardMemory = s.reset ? [] : s.board.slice();
    if (s.eff != null) {
      setEff(s.eff);
      lab.played = null; lab.hold = false;
    } else if (s.actions.length < lab.actions.length) lab.hold = true;   // went back: the bot's spot is wanted, not replayed
    lab.actions = s.actions;
    lab.err = null;
    lab.padRank = null;
    if (s.reset) { lab.last = null; lab.played = null; lab.hold = false; }
    box.value = "";
    pickerClose(false);
    renderAll();
    ask();
    box.focus();
  }

  /* H and E: a key that opens one question, answered with Enter. Made for
     a program at the keyboard (an OCR reading the poker client): every
     step is one key, or one line and Enter, and nothing is sent early */
  function startEntry(kind) {
    const box = $("bl-line");
    lab.entry = kind;
    lab.padRank = null;
    box.value = "";
    $("bl-line-err").textContent = "";
    box.removeAttribute("aria-invalid");
    box.focus({ preventScroll: true });
    renderPrompt();
    renderAction();
  }

  function endEntry() {
    lab.entry = null;
    renderPrompt();
    renderAction();
  }

  /* The lab opens on a default hand and, with auto-play on, plays the bot's
     move for it. The first real cards replace that DEMO hand: its moves were
     the default cards' and must not stay under the new ones (audit
     2026-09-26: H 9s8s kept the AhKd open). Later card changes keep the moves
     on purpose: a program correcting a misread card mid-hand. */
  function leaveDemo() {
    if (!lab.demo) return;
    lab.demo = false;
    lab.actions = []; lab.board = []; lab.boardMemory = [];
    lab.played = null; lab.hold = false; lab.last = null;
  }

  function entrySubmit(text) {
    const box = $("bl-line");
    if (lab.entry === "stack") {
      const x = parseFloat(text.replace(",", ".").replace(/bb$/i, ""));
      if (!stackOk(x)) { lineError("stacks_bad"); return; }
      lab.entry = null;
      box.value = "";
      setEff(x);
      restartHand();
      box.focus();
      return;
    }
    // the hero's cards: two cards, and the seat may ride along ("AsKs sb")
    const tk = tokenize(text);
    if (tk.bad) { lineError("line_bad", tk.bad); return; }
    if (tk.dup) { lineError("bad_dup", tk.dup); return; }
    const toks = tk.tokens || [];
    const seatTok = (x) => x.t === "seat" && !x.digit;
    const cards = [].concat(...toks.filter((x) => x.t === "cards").map((x) => x.cards));
    const seat = toks.filter(seatTok).map((x) => x.seat).pop();
    if (cards.length !== 2 || toks.some((x) => x.t !== "cards" && !seatTok(x))) { lineError("line_hero_bad"); return; }
    const clash = cards.find((c) => lab.board.indexOf(c) >= 0);
    if (clash) { lineError("bad_dup", clash); return; }
    lab.entry = null;
    lab.undoReset = null;
    box.value = "";
    leaveDemo();
    // a new seat starts the hand over; new cards keep the moves so far
    if (seat && seat !== lab.seat) { lab.seat = seat; lab.actions = []; lab.board = []; lab.boardMemory = []; }
    lab.cards = cards;
    lab.err = null; lab.played = null; lab.hold = false; lab.last = null;
    pickerClose(false);
    renderAll();
    ask();
    box.focus();
  }

  /* ---------------- asking ---------------- */

  function setBusy(on) {
    const out = $("bl-answer");
    const sp = $("bl-spin");
    clearTimeout(lab.spinTimer);
    const act = $("bl-act");
    if (act) act.classList.toggle("busy", !!on && !lab.quietBusy);
    if (on) {
      out.setAttribute("aria-busy", "true");
      // a spinner only when the answer is slow: most come back in well under 300ms
      lab.spinTimer = setTimeout(() => {
        out.classList.add("waiting");
        $("bl-out").innerHTML = `<p class="bl-say bl-thinking"><span class="spinner" aria-hidden="true"></span>${esc(L("thinking"))}</p>`;
      }, 300);
    } else {
      out.removeAttribute("aria-busy");
      if (sp) sp.hidden = true;
      out.classList.remove("waiting");
    }
  }

  async function ask() {
    clearTimeout(lab.retryTimer);
    if (lab.cards.filter(Boolean).length < 2) { lab.last = null; renderAll(); return; }
    // one question at a time: a change made while one is out is asked next
    if (lab.busy) { lab.pending = true; return; }
    lab.busy = true;
    lab.pending = false;
    setBusy(true);
    const sent = buildRequest(lab);
    let j = null, http = 0;
    try {
      const r = await fetch("/api/botlab/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sent),
      });
      http = r.status;
      if (r.status === 403) j = { ok: false, locked: true };
      else if (r.status === 429) j = { ok: false, code: "slow", wait: 60 };
      else if (!r.ok) j = { ok: false, http: r.status };
      else j = await r.json();
    } catch (e) {
      j = { ok: false, net: true };
    }
    lab.busy = false;
    lab.quietBusy = false;
    setBusy(false);
    if (lab.pending) { ask(); return; }
    if (j.locked) {
      lab.unlocked = false;
      showButton();
      close();
      lockOpen(L("lock_again"));
      return;
    }
    if (!j.ok) {
      const retry = !!j.retry;
      // a move the rules refuse must not stay in the hand: it made every
      // later question fail the same way (audit 2026-09-26: one mistyped
      // "x" facing a bet locked the hand). The server names the action.
      if (j.code === "rule" && typeof j.error === "string") {
        const m = /^action ([0-9]+)[^0-9]/.exec(j.error);
        const n = m ? parseInt(m[1], 10) : 0;
        if (n >= 1 && n <= lab.actions.length && lab.last && lab.last.spot) {
          // back to the last good spot, which is still on screen: the
          // refusal is a note by the box (like a typo), not a dead end
          lab.actions = lab.actions.slice(0, n - 1);
          lab.err = null;
          renderAll();
          const note = $("bl-line-err");
          if (note) note.textContent = errorText(lab.lang, j) + " (" + j.error + ")";
          return;
        }
      }
      lab.err = {
        text: j.net ? L("err_net") : j.http ? L("err_http", { n: http }) : errorText(lab.lang, j),
        // the rules engine words its reasons in English only: show it as a detail
        detail: j.code === "rule" ? j.error : "",
        retryBtn: !retry,
        until: j.code === "slow" && j.wait ? Date.now() + j.wait * 1000 : 0,
      };
      clearInterval(lab.countTimer);
      if (lab.err.until) {
        lab.countTimer = setInterval(() => {
          const b = $("bl-retry");
          const left = Math.ceil((lab.err && lab.err.until ? lab.err.until - Date.now() : 0) / 1000);
          if (!b || !lab.err) { clearInterval(lab.countTimer); return; }
          if (left > 0) { b.textContent = L("retry_in", { s: left }); b.disabled = true; }
          else { b.textContent = L("retry"); b.disabled = false; clearInterval(lab.countTimer); }
        }, 1000);
      }
      if (retry) lab.retryTimer = setTimeout(ask, 2500);
      // keep the last good picture on screen
      renderAnswer();
      return;
    }
    lab.err = null;
    lab.last = j;
    const s = j.spot;
    // the board shows only what the street in play has dealt: after going
    // back, later cards are kept aside and dealt again when play gets there
    const shows = { preflop: 0, flop: 3, turn: 4, river: 5 }[s.street];
    if (!s.finished && shows != null && lab.board.length > shows) {
      lab.boardMemory = lab.board.slice();
      lab.board = lab.board.slice(0, shows);
    }
    if (s && !s.finished && s.board_needed > 0) {
      const again = lab.boardMemory.slice(lab.board.length, lab.board.length + s.board_needed);
      const clash = again.some((c) => lab.cards.indexOf(c) >= 0 || lab.board.indexOf(c) >= 0);
      if (again.length === s.board_needed && !clash) {
        lab.board = lab.board.concat(again);
        ask();
        return;
      }
    }
    lab.boardWant = lab.board.length + (s.board_needed || 0);
    // the bot's turn: with auto-play on, its draw goes in at once and the
    // page moves on to the opponent, keeping the mix on screen. Not right
    // after going back, or the bot's spot could never be looked at.
    if (lab.auto && !lab.hold && j.decision && !s.finished && !(s.board_needed > 0)) {
      const dm = drawMove();
      if (dm) {
        lab.played = { decision: j.decision, street: s.street, seat: s.to_act, n: lab.actions.length + 1, a: dm.a, words: dm.words, spot: s };
        // the move is settled: the banner stays bright while the page asks what comes next
        lab.quietBusy = true;
        play(dm.a);
        return;
      }
    }
    lab.hold = false;
    // a board picker left open by an earlier street is stale now
    if (lab.slot && lab.slot.g === "board" && !(s.board_needed > 0)) pickerClose(false);
    renderAll();
    // play reached a street whose cards are missing: open the picker there
    // (not with the keypad up: the pad asks for them)
    if (!s.finished && s.board_needed > 0 && !lab.pad) {
      pickerOpen({ g: "board", i: lab.board.length }, false);
    }
    // something typed while the answer was out may be complete now
    maybeAutoSend();
  }

  /* keys that need no Enter: a single-letter move or command, and the
     cards once the box holds as many as the street wants */
  function maybeAutoSend() {
    const box = $("bl-line");
    if (!box || lab.busy) return;
    const v = (box.value || "").trim().toLowerCase();
    if (!v || lab.entry) return;   // after H or E, Enter sends
    const mode = padMode();
    if (v === "u" || v === "n") { lineSubmit(); return; }
    // f x c a go at once (a is all-in: the next hand's cards mid-hand come
    // after R, or an ace would shove; u takes a stray all-in back)
    if (/^(f|x|c|a)$/.test(v) && (mode === "opp" || mode === "bot")) { lineSubmit(); return; }
    const tk = tokenize(v);
    if (mode !== "hole" && mode !== "board") {
      // two cards typed while no card is asked for: probably the next hand's,
      // but a slip must not throw a live hand away. Say what Enter will do
      const nc = nextCards(v);
      $("bl-line-err").textContent = nc ? L("line_newhand", { cards: nc.map(cardText).join(" ") }) : "";
      return;
    }
    if (!tk.tokens || !tk.tokens.length || tk.tokens[tk.tokens.length - 1].t !== "cards") return;
    const r = applyTokens(lab, tk.tokens);
    if (!r.state) return;
    const have = mode === "hole" ? r.state.cards.length : r.state.board.length - lab.board.length;
    if (have >= needCount(mode)) lineSubmit();
  }

  /* the box holds exactly two cards while the lab asks for none: the next
     hand's cards, started only by Enter */
  function nextCards(text) {
    const mode = padMode();
    if (lab.entry || mode === "hole" || mode === "board") return null;
    const tk = tokenize(String(text || "").trim().toLowerCase());
    const t0 = tk.tokens && tk.tokens.length === 1 && tk.tokens[0];
    return t0 && t0.t === "cards" && t0.cards.length === 2 ? t0.cards : null;
  }

  /* Enter on those cards: a new hand with them. A finished hand moves on as
     Enter would (seats swap); mid-hand it starts over in the same seat, as
     R does. u straight after brings the old hand back */
  function newHandWith(cards) {
    const box = $("bl-line");
    const over = padMode() === "over";
    const snap = { cards: lab.cards.slice(), board: lab.board.slice(), actions: lab.actions.slice(), seat: lab.seat };
    box.value = "";
    $("bl-line-err").textContent = "";
    nextHand(over ? undefined : true);
    lab.undoReset = snap;
    lab.demo = false;
    lab.cards = cards.slice();
    renderAll();
    ask();
    box.focus({ preventScroll: true });
  }

  /* ---------------- wiring ---------------- */

  function trapFocus(e) {
    if (e.key !== "Tab") return;
    const m = $("botlab-modal");
    if (m.classList.contains("hidden")) return;
    const dlg = m.querySelector(".modal");
    const f = Array.from(dlg.querySelectorAll("button, input, summary, [tabindex='0']"))
      .filter((el) => !el.disabled && el.offsetParent !== null && el.getAttribute("tabindex") !== "-1");
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === dlg)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  async function init() {
    lab.ready = (async () => {
      let me = null;
      try {
        const r = await fetch("/api/billing/me");
        if (r.ok) me = await r.json();
      } catch (e) { /* offline: stays locked */ }
      lab.unlocked = !!(me && (me.owner || (me.features || []).indexOf("botlab") >= 0));
      lab.owner = !!(me && me.owner);
      showButton();
      renderUsageBox();
    })();
    applyLang();
    showButton();
    const btn = $("botlab-btn");
    if (btn) btn.onclick = onButton;
    const form = $("bl-lock-form");
    if (form) form.onsubmit = redeem;
    const lc = $("bl-lock-close");
    if (lc) lc.onclick = () => lockClose();
    const lock = $("bl-lock");
    if (lock) {
      lock.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); lockClose(); } });
      document.addEventListener("mousedown", (e) => {
        if (!lock.hidden && !lock.contains(e.target) && e.target !== btn && !(btn && btn.contains(e.target))) lockClose(false);
      });
      window.addEventListener("resize", () => { if (!lock.hidden) lockOpen($("bl-redeem-msg").textContent); });
    }
    const chk = $("chk-botlab");
    if (chk) chk.onchange = () => { store("osBotLabHide", chk.checked ? null : "1"); showButton(); };
    $("bl-close").onclick = close;
    for (const lg of ["en", "vi"]) $("bl-lang-" + lg).onclick = () => setLang(lg);
    for (const s of ["SB", "BB"]) {
      $("bl-seat-" + s).onclick = () => {
        if (lab.seat === s) return;
        lab.seat = s;
        lab.actions = [];
        renderAll();
        ask();
      };
    }
    $("bl-line-form").onsubmit = lineSubmit;
    $("bl-eff").addEventListener("change", stacksChanged);
    $("bl-stacks-reset").onclick = () => { setEff(100); restartHand(); };
    $("bl-next").onclick = nextHand;
    $("bl-line").addEventListener("input", () => { if (lab.pad) renderPad(); maybeAutoSend(); });
    $("bl-line").addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!$("bl-line").value && !lab.entry) return;     // an empty box: Escape closes the lab
      e.stopPropagation();
      $("bl-line").value = ""; $("bl-line-err").textContent = ""; lab.padRank = null;
      if (lab.entry) endEntry(); else renderPad();
    });
    $("botlab-modal").addEventListener("keydown", keyToBox);
    $("botlab-modal").addEventListener("click", clickToBox);
    // closed by Escape or the backdrop (extras.js): the title goes back too
    new MutationObserver(() => { if ($("botlab-modal").classList.contains("hidden")) titleLab(false); })
      .observe($("botlab-modal"), { attributes: true, attributeFilter: ["class"] });
    $("bl-tg-pad").onclick = () => { lab.pad = !lab.pad; store("osBotLabPad", lab.pad ? "1" : "0"); renderAll(); };
    $("bl-tg-auto").onclick = () => { lab.auto = !lab.auto; store("osBotLabAuto", lab.auto ? "1" : "0"); renderAll(); };
    $("bl-ranks").addEventListener("keydown", gridKeys);
    $("bl-suits").addEventListener("keydown", gridKeys);
    $("bl-pick-done").onclick = () => pickerClose(true);
    $("bl-pick-remove").onclick = removeCard;
    $("bl-typed-form").onsubmit = (e) => { e.preventDefault(); typed(); };
    $("bl-picker").addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.stopPropagation(); pickerClose(true); }
    });
    $("botlab-modal").addEventListener("keydown", trapFocus);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
