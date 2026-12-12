#!/usr/bin/env python3
"""Maquettes v2 de WORK-23 : démo « l'humain garde la main », 3 scénarios, 3 variantes.

Usage : python3 build.py <racine du site (origin/main)> <dossier de sortie>

L'en-tête du site, #approche et Avantages sont extraits tels quels de index.html
et ar/index.html ; la <figure class="agent-demo"> est AJOUTÉE entre
.approach-text et .approach-steps. Rien n'est retiré. CSS, polices et images
nécessaires copiés dans <sortie>/site/ ; la copie du sprite reçoit les symboles
Phosphor Regular de la spec (tracés copiés à l'identique). Le dépôt n'est pas modifié.
"""
import html
import re
import shutil
import sys
from pathlib import Path

BASE = Path(sys.argv[1]).resolve()
OUT = Path(sys.argv[2]).resolve()
SRC = Path(__file__).resolve().parent

NB = ' '

T = {
 'fr': {
  'outil': "Boîte de travail de l'agent", 'tag': 'Exemple', 'cas': "Cas d'usage",
  'onglets': ['Support client', 'Prospection', 'Commandes'],
  'prec': 'Scénario précédent', 'suiv': 'Scénario suivant', 'carrousel': 'carrousel', 'diapo': 'diapositive', 'sur': 'sur',
  'pause': 'Mettre la démonstration en pause', 'play': 'Relancer la démonstration',
  'pied': "Rien n'est parti sans vous", 'agent': 'Agent', 'brouillon': 'Réponse préparée', 'a': 'À :', 're': 'Re :',
  's1': dict(av='CM', de='Claire Martin', objet='Facture de mars', heure=f'9{NB}h{NB}02',
             badges=['Nouveau', 'En préparation', 'À valider', 'Envoyé'],
             msg=f'«{NB}Bonjour, pourriez-vous me renvoyer la facture de mars{NB}? Je ne la retrouve plus.{NB}»',
             l1='Recherche dans vos factures…', l2a='Facture ', l2b=' retrouvée', ko='84 Ko',
             brouillon='Bonjour Madame Martin, voici la facture de mars en pièce jointe. Bonne journée.',
             go='Valider et envoyer', edit='Modifier', ok=f'Envoyé · 9{NB}h{NB}05'),
  's2': dict(av='JM', de='Julien Morel · Société Morel', canal='Formulaire du site', objet='Demande de renseignements', heure=f'10{NB}h{NB}14',
             badges=['Nouveau contact', 'Qualifié', 'À valider', 'Modifié par vous', 'Envoyé'],
             msg=f'«{NB}Bonjour, nous cherchons à automatiser nos relances clients. Pouvez-vous nous rappeler{NB}?{NB}»',
             l1=f'Qualification{NB}: demande sérieuse · priorité haute', l2='Agenda consulté · 2 créneaux libres cette semaine',
             b1='Bonjour Monsieur Morel, merci pour votre message. Je vous propose un appel de 30 minutes ', old=f'jeudi à 10{NB}h', new=f'mardi à 14{NB}h', b2='.',
             mark='Modifié par vous', go='Envoyer', edit='Modifier', ok=f'Envoyé · 10{NB}h{NB}17'),
  's3': dict(av='DS', de='Dupuis SARL', objet=f'Commande n°{NB}2047', ref=f'n°{NB}2047', heure=f'11{NB}h{NB}40',
             badges=['Reçue', 'Vérification', 'En attente de votre décision', 'Corrigée par vous'],
             cols=['Article', 'Quantité'], lignes=[('Ramettes de papier A4', '400'), ("Cartouches d'encre noire", '6'), ('Classeurs à levier', '12')],
             l1='Vérification de la commande…',
             alerte=f'Quantité inhabituelle{NB}: 400 au lieu de 40 en moyenne.', attente=f"J'ai mis la commande en attente. Que souhaitez-vous faire{NB}?",
             valider='Valider la commande', choix=['Corriger à 40', 'Confirmer 400', 'Refuser'],
             ok="Commande corrigée à 40 · rien n'a été validé sans vous"),
 },
 'ar': {
  'outil': 'مساحة عمل الوكيل', 'tag': 'مثال', 'cas': 'حالات الاستخدام',
  'onglets': ['دعم العملاء', 'استقطاب العملاء', 'الطلبيات'],
  'prec': 'السيناريو السابق', 'suiv': 'السيناريو التالي', 'carrousel': 'عرض دوّار', 'diapo': 'شريحة', 'sur': 'من',
  'pause': 'إيقاف العرض مؤقتًا', 'play': 'تشغيل العرض',
  'pied': 'لم يُرسَل شيء دون موافقتكم', 'agent': 'الوكيل', 'brouillon': 'الرد المُعَدّ', 'a': 'إلى:', 're': 'رد:',
  's1': dict(av='ل ح', de='ليلى حداد', objet='فاتورة شهر مارس', heure='9:02',
             badges=['جديد', 'قيد التحضير', 'بانتظار موافقتك', 'تم الإرسال'],
             msg='«مرحبًا، هل يمكنكم إرسال فاتورة شهر مارس مرة أخرى؟ لم أعد أجدها.»',
             l1='جارٍ البحث في فواتيركم…', l2a='تم العثور على الفاتورة ', l2b='', ko='84 كيلوبايت',
             brouillon='مرحبًا السيدة حداد، تجدون فاتورة شهر مارس في المرفق. يومًا سعيدًا.',
             go='الموافقة والإرسال', edit='تعديل', ok='تم الإرسال · 9:05'),
  's2': dict(av='ي م', de='يوسف منصور · شركة منصور', canal='نموذج الموقع', objet='طلب معلومات', heure='10:14',
             badges=['عميل جديد', 'مؤهَّل', 'بانتظار موافقتك', 'عدّلتموه بأنفسكم', 'تم الإرسال'],
             msg='«مرحبًا، نريد أتمتة متابعة عملائنا. هل يمكنكم الاتصال بنا؟»',
             l1='التصنيف: طلب جاد · أولوية عالية', l2='تم الاطلاع على الأجندة · موعدان متاحان هذا الأسبوع',
             b1='مرحبًا السيد منصور، شكرًا على رسالتكم. أقترح مكالمة مدتها 30 دقيقة يوم ', old='الخميس الساعة 10 صباحًا', new='الثلاثاء الساعة 2 ظهرًا', b2='.',
             mark='عدّلتموه بأنفسكم', go='إرسال', edit='تعديل', ok='تم الإرسال · 10:17'),
  's3': dict(av='ن', de='شركة النور', objet='الطلبية رقم 2047', ref='2047', heure='11:40',
             badges=['مستلمة', 'قيد التحقق', 'بانتظار قراركم', 'صحّحتموها بأنفسكم'],
             cols=['الصنف', 'الكمية'], lignes=[('رزم ورق A4', '400'), ('خراطيش حبر أسود', '6'), ('ملفات بذراع', '12')],
             l1='جارٍ التحقق من الطلبية…',
             alerte='كمية غير معتادة: 400 بدلًا من 40 في المتوسط.', attente='أوقفتُ الطلبية مؤقتًا. ماذا تريدون أن تفعلوا؟',
             valider='اعتماد الطلبية', choix=['تصحيح إلى 40', 'تأكيد 400', 'رفض'],
             ok='صُحّحت الطلبية إلى 40 · لم يُعتمد شيء دون موافقتكم'),
 },
}

MAQUETTES = {
 'M1': dict(nom='Onglets', nav='tabs'),
 'M2': dict(nom='Carrousel', nav='carousel'),
 'M3': dict(nom='Boîte de réception', nav='tabs'),
}

ICONES = {}
for ligne in (SRC / 'icones.txt').read_text(encoding='utf-8').splitlines():
    nom, svg = ligne.split('|', 1)
    ICONES['ph-' + nom] = re.search(r'<svg[^>]*>(.*)</svg>', svg, re.S).group(1)

SPRITE = '../site/images/icons.svg'
images = set()


def ico(nom, cls='', attrs=''):
    c = ('icon ' + cls).strip()
    return f'<svg class="{c}"{attrs} aria-hidden="true" focusable="false"><use href="{SPRITE}#{nom}"></use></svg>'


def e(s):
    return html.escape(s, quote=False)




def badges(liste, bornes):
    out = []
    for i, (b, borne) in enumerate(zip(liste, bornes)):
        f, t = borne[0], borne[1]
        dernier = i == len(liste) - 1
        cls = 'ad-badge' + ''.join(f' is-{x}' for x in borne[2:]) + (' is-ok' if dernier else '')
        attrs = f' data-from="{f}"' + ('' if dernier else f' data-to="{t}" aria-hidden="true"')
        out.append(f'<span class="{cls}"{attrs}>{e(b)}</span>')
    return '<span class="ad-badges">' + ''.join(out) + '</span>'


def objet_html(s):
    o = e(s['objet'])
    if s.get('ref'):
        o = o.replace(e(s['ref']), f'<bdi dir="ltr">{e(s["ref"])}</bdi>')
    return o


def entete(s, bornes, canal=None):
    sous = f'<span class="ad-channel">{e(canal)}</span> · ' if canal else ''
    return (
        '<div class="ad-msg">\n'
        f'                        <span class="ad-avatar" aria-hidden="true">{e(s["av"])}</span>\n'
        f'                        <span class="ad-who"><span class="ad-from">{e(s["de"])}</span>'
        f'<span class="ad-subject">{sous}{objet_html(s)}</span></span>\n'
        f'                        <span class="ad-time"><bdi dir="ltr">{e(s["heure"])}</bdi></span>\n'
        f'                        {badges(s["badges"], bornes)}\n'
        '                    </div>')


def ligne_log(frm, texte, fin='ph-check', extra='', etat=None):
    """Ligne du journal : un fantôme réserve sa place jusqu'à son apparition."""
    if etat is None:
        spin = ico('ph-circle-notch', 'ad-spin', f' data-from="{frm}" data-to="{frm}"')
        ok = ico(fin, 'ad-done' + (' is-risk' if fin == 'ph-warning' else ''), f' data-from="{frm + 1}"')
        etat = spin + ok
    fantome = '<i></i><i class="is-chip"></i>' if extra else '<i></i>'
    return (f'<li class="ad-step"><span class="ad-ghost" data-to="{frm - 1}" aria-hidden="true">{fantome}</span>'
            f'<span class="ad-real" data-from="{frm}"><span class="ad-state">{etat}</span>'
            f'<span class="ad-line">{texte}</span>{extra}</span></li>')


def bouton(txt, ready=None, click=None):
    if ready is None:
        return f'<span class="ad-btn">{e(txt)}</span>'
    return (f'<span class="ad-btn is-go" data-ready="{ready}" data-click="{click}">'
            f'<span class="ad-btn-off">{e(txt)}</span><span class="ad-btn-on">{e(txt)}</span></span>')


def travail(t, lignes, apres=''):
    return (
        '<div class="ad-work">\n'
        f'                        <span class="ad-label">{e(t["agent"])}</span>\n'
        f'                        <ul class="ad-log">{"".join(lignes)}</ul>{apres}\n'
        '                    </div>')


def barre(actions, ok, pied=None):
    acts = ''.join(f'<span class="ad-actions" data-from="{f}" data-to="{to}" aria-hidden="true">{h}</span>'
                   for f, to, h in actions)
    p = f'<span class="ad-pied">{e(pied)}</span>' if pied else ''
    return (
        '<div class="ad-bar">\n'
        f'                        {acts}\n'
        f'                        <span class="ad-confirm" data-from="6"><span class="ad-ok-line">{ico("ph-check")}'
        f'<span>{e(ok)}</span></span>{p}</span>\n'
        '                    </div>')


def brouillon(t, s, skel_to, n_skel, type_from, contenu, apres=''):
    nom = s['de'].split(' · ')[0]
    return (
        '<div class="ad-draft">\n'
        f'                        <span class="ad-label">{e(t["brouillon"])}</span>\n'
        f'                        <span class="ad-to">{e(t["a"])} {e(nom)} · {e(t["re"])} {e(s["objet"])}</span>\n'
        '                        <span class="ad-slot">\n'
        f'                            <span class="ad-skel" data-from="1" data-to="{skel_to}" aria-hidden="true">{"<i></i>" * n_skel}</span>\n'
        f'                            <span class="ad-type" data-from="{type_from}">{contenu}</span>\n'
        f'                        </span>{apres}\n'
        '                    </div>')


def panneau(n, t, durees, entree, sortie):
    return (
        f'<section class="ad-panel" id="ad-p{n}" data-scenario="{n}" data-durations="{durees}">\n'
        f'                <h3 class="ad-case">{e(t["onglets"][n - 1])}</h3>\n'
        '                <div class="ad-in">\n'
        f'                    {entree}\n'
        '                </div>\n'
        '                <div class="ad-out">\n'
        f'                    {sortie}\n'
        '                </div>\n'
        '            </section>')


def scenario1(t):
    s = t['s1']
    ref = '<bdi dir="ltr">F-0312</bdi>'
    pdf = (f'<span class="ad-file" data-from="3"><span class="ad-pdf" aria-hidden="true">PDF</span>'
           f'<span class="ad-fmeta"><span class="ad-fname"><bdi dir="ltr">F-0312.pdf</bdi></span>'
           f'<span class="ad-fsize">{e(s["ko"])}</span></span></span>')
    log = [ligne_log(2, e(s['l1'])),
           ligne_log(3, f'{e(s["l2a"])}{ref}{e(s["l2b"])}', extra=pdf, etat=ico('ph-check', 'ad-done'))]
    entree = '\n                    '.join([
        entete(s, [(1, 1), (2, 3), (4, 5, 'wait'), (6, 6)]),
        f'<p class="ad-body">{e(s["msg"])}</p>',
        travail(t, log)])
    pj = f'\n                        <span class="ad-attach" data-from="4">{ico("ph-paperclip")}<bdi dir="ltr">F-0312.pdf</bdi></span>'
    sortie = '\n                    '.join([
        brouillon(t, s, 3, 2, 4, e(s['brouillon']), pj),
        barre([(1, 5, bouton(s['go'], 4, 5) + bouton(s['edit']))], s['ok'], t['pied'])])
    return panneau(1, t, '2200,1800,1900,2600,1800,3000', entree, sortie)


def scenario2(t):
    s = t['s2']
    entree = '\n                    '.join([
        entete(s, [(1, 1), (2, 2), (3, 3, 'wait'), (4, 5, 'wait'), (6, 6)], canal=s['canal']),
        f'<p class="ad-body">{e(s["msg"])}</p>',
        travail(t, [ligne_log(2, e(s['l1'])), ligne_log(3, e(s['l2']), etat=ico('ph-check', 'ad-done'))])])
    # Le point final suit chaque variante : pas d'espace visible avant lui
    edit = (f'<span class="ad-edit" data-click="4"><span class="ad-sel" aria-hidden="true"></span>'
            f'<span class="ad-new" data-from="4"><span class="ad-u">{e(s["new"])}</span>{e(s["b2"])}</span>'
            f'<span class="ad-old" data-to="3" aria-hidden="true">{e(s["old"])}{e(s["b2"])}</span></span>')
    marque = f'\n                        <span class="ad-mark" data-from="4">{e(s["mark"])}</span>'
    sortie = '\n                    '.join([
        brouillon(t, s, 2, 3, 3, e(s['b1']) + f'<span class="ad-nobr">{edit}</span>', marque),
        barre([(1, 5, bouton(s['go'], 3, 5) + bouton(s['edit']))], s['ok'])])
    return panneau(2, t, '2200,1800,2700,2800,1800,3000', entree, sortie)


def scenario3(t):
    s = t['s3']
    lignes = []
    for i, (art, qte) in enumerate(s['lignes']):
        if i == 0:
            q = (f'<span class="ad-qty"><span class="ad-new" data-from="6">40</span>'
                 f'<span class="ad-old" data-to="5" aria-hidden="true">{qte}</span></span>')
            lignes.append(f'<tr class="ad-row-risk" data-flag="3-5"><td><span class="ad-flag" data-from="3" data-to="5" aria-hidden="true">'
                          f'{ico("ph-warning")}</span>{e(art)}</td><td>{q}</td></tr>')
        else:
            lignes.append(f'<tr><td>{e(art)}</td><td>{e(qte)}</td></tr>')
    entree = (entete(s, [(1, 1), (2, 2), (3, 5, 'risk'), (6, 6)]) + '\n'
              '                    <table class="ad-order">\n'
              f'                        <thead><tr><th scope="col">{e(s["cols"][0])}</th><th scope="col">{e(s["cols"][1])}</th></tr></thead>\n'
              f'                        <tbody>{"".join(lignes)}</tbody>\n'
              '                    </table>')
    alerte = (f'\n                        <div class="ad-alert-slot"><span class="ad-ghost is-block" data-to="2" aria-hidden="true"><i></i><i></i></span>'
              f'<p class="ad-alert" data-from="3">{ico("ph-warning")}'
              f'<span><strong>{e(s["alerte"])}</strong> {e(s["attente"])}</span></p></div>')
    choix = bouton(s['choix'][0], 4, 5) + bouton(s['choix'][1]) + bouton(s['choix'][2])
    sortie = '\n                    '.join([
        travail(t, [ligne_log(2, e(s['l1']), fin='ph-warning')], alerte),
        barre([(1, 3, bouton(s['valider'])), (4, 5, choix)], s['ok'])])
    return panneau(3, t, '2200,1800,2400,1900,1800,3200', entree, sortie)


def nav(t, kind, mq, lang):
    if kind == 'carousel':
        prec, suiv = ('ph-caret-right', 'ph-caret-left') if lang == 'ar' else ('ph-caret-left', 'ph-caret-right')
        return (
            '<div class="ad-nav ad-carousel" hidden>\n'
            f'                <button type="button" class="ad-arrow ad-prev" aria-label="{t["prec"]}">{ico(prec)}</button>\n'
            '                <span class="ad-where" aria-hidden="true"><span class="ad-count"><span class="ad-count-cur">1</span> / 3</span>'
            '<span class="ad-dots"><i class="ad-dot"></i><i class="ad-dot"></i><i class="ad-dot"></i></span></span>\n'
            f'                <button type="button" class="ad-arrow ad-next" aria-label="{t["suiv"]}">{ico(suiv)}</button>\n'
            '            </div>')
    onglets = []
    for i, nom in enumerate(t['onglets']):
        s = t[f's{i + 1}']
        if mq == 'M3':
            inner = (f'<span class="ad-avatar" aria-hidden="true">{e(s["av"])}</span><span class="ad-tab-txt">'
                     f'<span class="ad-tab-name">{e(nom)}</span>'
                     f'<span class="ad-tab-sub">{e(s["de"].split(" · ")[0])} · {objet_html(s)}</span></span>')
        else:
            inner = f'<span class="ad-tab-name">{e(nom)}</span>'
        sel = 'true' if i == 0 else 'false'
        tab = '' if i == 0 else ' tabindex="-1"'
        onglets.append(f'<button type="button" class="ad-tab" role="tab" id="ad-t{i + 1}" aria-controls="ad-p{i + 1}" '
                       f'aria-selected="{sel}"{tab}>{inner}</button>')
    return (f'<div class="ad-nav ad-tabs" role="tablist" aria-label="{t["cas"]}" hidden>\n'
            f'                {"".join(onglets)}\n'
            '            </div>')


def figure(lang, mq, conf):
    t = T[lang]
    kind = conf['nav']
    corps = '\n            '.join([scenario1(t), scenario2(t), scenario3(t)])
    toggle = (f'<button type="button" class="ad-toggle" aria-pressed="false" aria-label="{t["pause"]}" '
              f'data-label-pause="{t["pause"]}" data-label-play="{t["play"]}" hidden>'
              f'{ico("ph-pause", "icon-pause")}{ico("ph-play", "icon-play")}</button>')
    titre = ('<div class="ad-titlebar">\n'
             f'                <span class="ad-app">{ico("ph-tray")}<span>{e(t["outil"])}</span></span>\n'
             f'                <span class="ad-tag">{e(t["tag"])}</span>\n'
             f'                {toggle}\n'
             '            </div>')
    n = nav(t, kind, mq, lang)
    roles = (f' data-label-role="{t["carrousel"]}" data-label-slide="{t["diapo"]}" data-label-of="{t["sur"]}" data-label="{t["cas"]}"'
             if kind == 'carousel' else '')
    panneaux = f'<div class="ad-panels"{roles}>\n            {corps}\n            </div>'
    j = '\n            '
    if mq == 'M1':
        inner = j.join([n, '<div class="ad-window">', titre, panneaux, '</div>'])
    elif mq == 'M2':
        inner = j.join(['<div class="ad-window">', titre, n, panneaux, '</div>'])
    else:
        inner = j.join(['<div class="ad-window">', titre, '<div class="ad-split">', n, panneaux, '</div>', '</div>'])
    return (
        '\n        <!-- Démonstration : l\'humain garde la main sur l\'IA (exemples fictifs) -->\n'
        f'        <figure class="agent-demo" data-variant="{mq.lower()}" data-nav="{kind}" aria-label="{e(t["outil"])} · {e(t["tag"])}">\n'
        f'            {inner}\n'
        f'            <span class="ad-cursor" aria-hidden="true">{ico("ph-cursor")}</span>\n'
        '        </figure>\n')


def read(p):
    return (BASE / p).read_text(encoding='utf-8')


def bloc(src, debut_re, balise):
    m = re.search(debut_re, src)
    i, prof = m.start(), 0
    for tk in re.finditer(rf'<{balise}\b|</{balise}>', src[i:]):
        prof += -1 if tk.group().startswith('</') else 1
        if prof == 0:
            return src[i:i + tk.end()]
    raise SystemExit(debut_re)


def chemins(fragment):
    def rep(m):
        images.add(m.group(2).split('#')[0])
        return m.group(1) + '../site/images/' + m.group(2)
    return re.sub(r'((?:src|srcset|href)="|, )(?:\.\./|/)?images/([^" ,]+)', rep, fragment)


def page(lang, mq, conf):
    src = read('index.html' if lang == 'fr' else 'ar/index.html')
    tete = re.search(r'<html[^>]*>', src).group().replace('data-theme="dark"', f'data-theme="dark" data-maquette="{mq}"')
    style = re.search(r'<style>.*?</style>', src, re.S).group()
    header = bloc(src, r'<header\b', 'header')
    approche = bloc(src, r'<section id="approche"', 'section')
    avantages = bloc(src, r'<section id="avantages"', 'section')
    header = re.sub(r'href="(?!#)[^"]*"', 'href="#"', header.replace('/images/icons.svg', 'images/icons.svg'))
    texte = bloc(approche, r'<div class="approach-text', 'div')
    approche = approche.replace(texte, texte + '\n' + figure(lang, mq, conf), 1)
    corps = chemins(header + '\n\n    <main>\n    ' + approche + '\n\n    ' + avantages + '\n    </main>')
    rtl = '\n    <link rel="stylesheet" href="../site/css/rtl.css">' if lang == 'ar' else ''
    return f'''<!DOCTYPE html>
{tete}
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex, nofollow">
    <title>WORK-23 v2 · {mq} {conf['nom']} · {lang.upper()}</title>
    <script src="../commun/tete.js"></script>
    <link rel="stylesheet" href="../site/css/fonts.css">
    <link rel="stylesheet" href="../site/css/styles.css">
    <link rel="stylesheet" href="../site/css/dark-mode.css">{rtl}
    {style}
    <!-- Proposé pour le Build : css/demo.css = commun/demo.css + {mq}/variante.css -->
    <link rel="stylesheet" href="../commun/demo.css">
    <link rel="stylesheet" href="variante.css">
    <link rel="stylesheet" href="../commun/maquette.css">
</head>
<body>
{corps}

    <nav class="mq-barre" aria-label="Maquettes" data-lang="{lang}"></nav>
    <script src="../site/js/animations.js" defer></script>
    <!-- Proposé pour le Build : js/demo.js -->
    <script src="../commun/demo.js" defer></script>
    <script src="../commun/maquette.js" defer></script>
</body>
</html>
'''


def main():
    for mq, conf in MAQUETTES.items():
        (OUT / mq).mkdir(parents=True, exist_ok=True)
        for lang in ('fr', 'ar'):
            (OUT / mq / f'{lang}.html').write_text(page(lang, mq, conf), encoding='utf-8')
    site = OUT / 'site'
    for d in ('css', 'images', 'fonts', 'js'):
        (site / d).mkdir(parents=True, exist_ok=True)
    for f in ('fonts.css', 'styles.css', 'dark-mode.css', 'rtl.css'):
        shutil.copy(BASE / 'css' / f, site / 'css' / f)
    shutil.copy(BASE / 'js' / 'animations.js', site / 'js' / 'animations.js')
    for f in (BASE / 'fonts').glob('*.woff2'):
        shutil.copy(f, site / 'fonts' / f.name)
    for img in sorted(images):
        if img != 'icons.svg':
            shutil.copy(BASE / 'images' / img, site / 'images' / img)
    sprite = (BASE / 'images' / 'icons.svg').read_text(encoding='utf-8')
    avant, fin, apres = sprite.rpartition('</svg>')
    ajout = ''.join(f'  <symbol id="{k}" viewBox="0 0 256 256">{v}</symbol>\n' for k, v in ICONES.items() if f'id="{k}"' not in sprite)
    (site / 'images' / 'icons.svg').write_text(avant + ajout + fin + apres, encoding='utf-8')


main()
