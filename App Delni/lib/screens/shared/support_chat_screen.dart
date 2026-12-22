import 'dart:async';
import 'package:flutter/material.dart';
import '../../api_service.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../models.dart';
import '../../widgets/account_widgets.dart';
import '../../widgets/common.dart';

/// «تواصل مع الإدارة»: the account's support chat with the Delni administration (as on the platform's dashboards).
/// The same conversation as the platform; the admin answers from the admin dashboard.
class SupportChatTile extends StatelessWidget {
  const SupportChatTile({super.key});

  @override
  Widget build(BuildContext context) => MenuTile(
        icon: Icons.support_agent_rounded,
        title: context.tr('تواصل مع الإدارة', 'Contact support'),
        subtitle: context.tr('اكتب استفسارك وترد عليك إدارة دلّني', 'Write to the Delni team and get an answer'),
        tone: Tone.primary,
        onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const SupportChatScreen())),
      );
}

class _Msg {
  final int id;
  final bool fromAdmin;
  final String body;
  final String at;
  final bool pending;
  const _Msg(this.id, this.fromAdmin, this.body, this.at, {this.pending = false});
}

class SupportChatScreen extends StatefulWidget {
  const SupportChatScreen({super.key});

  @override
  State<SupportChatScreen> createState() => _SupportChatScreenState();
}

class _SupportChatScreenState extends State<SupportChatScreen> {
  List<_Msg>? _items;
  bool _failed = false;
  bool _sending = false;
  final _text = TextEditingController();
  final _scroll = ScrollController();
  Timer? _poll;

  @override
  void initState() {
    super.initState();
    _load();
    // New answers from the administration arrive while the chat is open
    _poll = Timer.periodic(const Duration(seconds: 15), (_) => _load(quiet: true));
  }

  @override
  void dispose() {
    _poll?.cancel();
    _text.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _load({bool quiet = false}) async {
    final list = await ApiService.fetchSupportMessages();
    if (!mounted) return;
    if (list == null) {
      if (!quiet) setState(() => _failed = true);
      return;
    }
    final before = _items?.length ?? 0;
    setState(() {
      _failed = false;
      _items = [
        for (final m in list) _Msg(jInt(m['id']), m['sender_role'] == 'admin', jStr(m['body']), jStr(m['created_at'])),
      ];
    });
    if ((_items?.length ?? 0) != before) _toEnd();
  }

  void _toEnd() => WidgetsBinding.instance.addPostFrameCallback((_) {
        if (_scroll.hasClients) _scroll.animateTo(_scroll.position.maxScrollExtent, duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
      });

  Future<void> _send() async {
    final body = _text.text.trim();
    if (body.isEmpty || _sending) return;
    setState(() {
      _sending = true;
      _items = [...?_items, _Msg(-1, false, body, '', pending: true)];
    });
    _text.clear();
    _toEnd();
    final r = await ApiService.sendSupportMessage(body);
    if (!mounted) return;
    setState(() => _sending = false);
    if (!r.success) {
      setState(() => _items = _items?.where((m) => !m.pending).toList());
      _text.text = body;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(r.message)));
      return;
    }
    await _load(quiet: true);
  }

  String _time(String at) => at.length >= 16 ? '${at.substring(0, 10)}  ${at.substring(11, 16)}' : at;

  @override
  Widget build(BuildContext context) {
    final items = _items;
    return Scaffold(
      appBar: AppBar(
        centerTitle: false,
        title: Row(children: [
          Container(
            width: 36,
            height: 36,
            decoration: const BoxDecoration(gradient: LinearGradient(colors: [AppColors.primary, AppColors.primaryGlow]), shape: BoxShape.circle),
            child: const Icon(Icons.support_agent_rounded, color: Colors.white, size: 20),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(context.tr('إدارة دلّني', 'Delni support'), style: AppText.h3),
              Text(context.tr('نرد عليك في أقرب وقت', 'We answer as soon as we can'), style: AppText.caption.copyWith(fontSize: 11)),
            ]),
          ),
        ]),
      ),
      body: Column(children: [
        Expanded(
          child: items == null
              ? (_failed
                  ? Center(
                      child: Column(mainAxisSize: MainAxisSize.min, children: [
                        Text(context.tr('تعذر تحميل المحادثة', 'Could not load the chat'), style: AppText.bodyMuted),
                        TextButton(onPressed: _load, child: Text(context.tr('إعادة المحاولة', 'Try again'))),
                      ]),
                    )
                  : const Center(child: CircularProgressIndicator()))
              : items.isEmpty
                  ? Center(
                      child: Padding(
                        padding: const EdgeInsets.all(32),
                        child: Column(mainAxisSize: MainAxisSize.min, children: [
                          Container(
                            width: 76,
                            height: 76,
                            decoration: const BoxDecoration(color: AppColors.primarySoft, shape: BoxShape.circle),
                            child: const Icon(Icons.forum_rounded, size: 36, color: AppColors.primary),
                          ),
                          const SizedBox(height: 14),
                          Text(context.tr('كيف نقدر نساعدك؟', 'How can we help?'), style: AppText.h2),
                          const SizedBox(height: 6),
                          Text(
                            context.tr('اكتب سؤالك أو مشكلتك، وتوصلك إجابة الإدارة هنا وفي الإشعارات.', 'Write your question; the answer arrives here and in your notifications.'),
                            style: AppText.bodyMuted,
                            textAlign: TextAlign.center,
                          ),
                        ]),
                      ),
                    )
                  : ListView.builder(
                      controller: _scroll,
                      padding: const EdgeInsets.fromLTRB(14, 14, 14, 8),
                      itemCount: items.length,
                      itemBuilder: (_, i) => _bubble(context, items[i]),
                    ),
        ),
        SafeArea(
          top: false,
          child: Container(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 10),
            decoration: const BoxDecoration(color: Colors.white, border: Border(top: BorderSide(color: AppColors.border))),
            child: Row(children: [
              Expanded(
                child: TextField(
                  controller: _text,
                  minLines: 1,
                  maxLines: 4,
                  maxLength: 2000,
                  textInputAction: TextInputAction.newline,
                  decoration: InputDecoration(
                    hintText: context.tr('اكتب رسالتك…', 'Write your message…'),
                    counterText: '',
                    filled: true,
                    fillColor: AppColors.sand,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(24), borderSide: const BorderSide(color: AppColors.border)),
                    enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(24), borderSide: const BorderSide(color: AppColors.border)),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Material(
                color: AppColors.primary,
                shape: const CircleBorder(),
                child: InkWell(
                  customBorder: const CircleBorder(),
                  onTap: _sending ? null : _send,
                  child: SizedBox(
                    width: 48,
                    height: 48,
                    child: _sending
                        ? const Padding(padding: EdgeInsets.all(14), child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                        : Icon(context.isAr ? Icons.send_rounded : Icons.send_rounded, color: Colors.white, textDirection: context.isAr ? TextDirection.rtl : TextDirection.ltr),
                  ),
                ),
              ),
            ]),
          ),
        ),
      ]),
    );
  }

  Widget _bubble(BuildContext context, _Msg m) {
    final mine = !m.fromAdmin;
    return Align(
      alignment: mine ? AlignmentDirectional.centerStart : AlignmentDirectional.centerEnd,
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.78),
        padding: const EdgeInsets.fromLTRB(14, 10, 14, 8),
        decoration: BoxDecoration(
          color: mine ? AppColors.primary : Colors.white,
          border: mine ? null : Border.all(color: AppColors.border),
          borderRadius: BorderRadiusDirectional.only(
            topStart: const Radius.circular(18),
            topEnd: const Radius.circular(18),
            bottomStart: Radius.circular(mine ? 4 : 18),
            bottomEnd: Radius.circular(mine ? 18 : 4),
          ),
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          if (!mine)
            Padding(
              padding: const EdgeInsets.only(bottom: 3),
              child: Text(context.tr('إدارة دلّني', 'Delni support'), style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: AppColors.brandOrange)),
            ),
          Text(m.body, style: TextStyle(fontSize: 14, height: 1.45, color: mine ? Colors.white : AppColors.navy)),
          const SizedBox(height: 3),
          Text(
            m.pending ? context.tr('جارٍ الإرسال…', 'Sending…') : _time(m.at),
            style: TextStyle(fontSize: 10, color: mine ? Colors.white70 : AppColors.mutedText),
          ),
        ]),
      ),
    );
  }
}
