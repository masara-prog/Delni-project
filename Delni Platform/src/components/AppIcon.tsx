import {
  AlarmClock, Amphora, Armchair, Ban, Banknote, Beef, Bell, Bot, Briefcase, Building, Building2, Bus, CalendarDays, Camera,
  Car, Castle, ChartColumn, Circle, CircleCheck, CircleDot, CircleX, Clapperboard, ClipboardList, Clock, Coffee, Compass,
  CreditCard, Crown, Download, Eye, FileText, Fish, Flag, Flame, Folder, Footprints, Frown, Gift, Hand, HandHeart, Heart,
  Hotel, Hourglass, House, IdCard, Image, Inbox, Info, KeyRound, Landmark, Leaf, Lightbulb, Link, Lock, Luggage, Mail,
  Map as MapIcon, MapPin, Megaphone, Meh, MessageCircle, Mountain, Paperclip, PartyPopper, PenLine, Phone, Pin, Plus,
  Receipt, RefreshCw, Sandwich, Save, Search, Settings, ShieldCheck, Shirt, ShoppingBag, Signal, Siren, Smartphone, Smile,
  SmilePlus, Sofa, Soup, Sparkles, SquareCheck, Star, Sun, Sunrise, Moon, Tag, Target, Tent, ThumbsDown, ThumbsUp, Ticket, Timer,
  Trash2, TreePalm, TriangleAlert, Trophy, Upload, User, Users, UtensilsCrossed, Wrench, Zap, type LucideIcon,
} from "lucide-react";

/**
 * The platform's small inline icons (they replaced the emojis that used to sit in labels and messages).
 * An icon is sized to the text around it (1em) and takes the text colour, so it sits in a line of text like a letter.
 */
const ICONS = {
  "alarm": AlarmClock, "amphora": Amphora, "armchair": Armchair, "ban": Ban, "banknote": Banknote, "beef": Beef, "bell": Bell,
  "bot": Bot, "briefcase": Briefcase, "building": Building, "building2": Building2, "bus": Bus, "calendar": CalendarDays,
  "camera": Camera, "car": Car, "castle": Castle, "chart": ChartColumn, "circle": Circle, "check": CircleCheck,
  "dot": CircleDot, "x": CircleX, "film": Clapperboard, "clipboard": ClipboardList, "clock": Clock, "coffee": Coffee,
  "compass": Compass, "card": CreditCard, "crown": Crown, "download": Download, "eye": Eye, "file": FileText, "fish": Fish,
  "flag": Flag, "flame": Flame, "folder": Folder, "footprints": Footprints, "frown": Frown, "gift": Gift, "hand": Hand,
  "hand-heart": HandHeart, "heart": Heart, "hotel": Hotel, "hourglass": Hourglass, "home": House, "id": IdCard, "image": Image,
  "inbox": Inbox, "info": Info, "key": KeyRound, "landmark": Landmark, "leaf": Leaf, "idea": Lightbulb, "link": Link,
  "lock": Lock, "luggage": Luggage, "mail": Mail, "map": MapIcon, "pin": MapPin, "megaphone": Megaphone, "meh": Meh,
  "chat": MessageCircle, "mountain": Mountain, "clip": Paperclip, "party": PartyPopper, "pen": PenLine, "phone": Phone,
  "pushpin": Pin, "plus": Plus, "receipt": Receipt, "refresh": RefreshCw, "sandwich": Sandwich, "save": Save,
  "search": Search, "settings": Settings, "shield": ShieldCheck, "shirt": Shirt, "bag": ShoppingBag, "signal": Signal,
  "siren": Siren, "mobile": Smartphone, "smile": Smile, "smile-plus": SmilePlus, "sofa": Sofa, "soup": Soup,
  "sparkles": Sparkles, "checkbox": SquareCheck, "star": Star, "sun": Sun, "sunrise": Sunrise, "moon": Moon, "tag": Tag, "target": Target,
  "tent": Tent, "thumbs-down": ThumbsDown, "thumbs-up": ThumbsUp, "ticket": Ticket, "timer": Timer, "trash": Trash2,
  "palm": TreePalm, "alert": TriangleAlert, "trophy": Trophy, "upload": Upload, "user": User, "users": Users,
  "food": UtensilsCrossed, "wrench": Wrench, "zap": Zap,
} satisfies Record<string, LucideIcon>;

export type AppIconName = keyof typeof ICONS;

export function AppIcon({ name, className = "" }: { name: AppIconName; className?: string }) {
  const Icon = ICONS[name];
  return <Icon aria-hidden="true" className={`inline-block w-[1em] h-[1em] align-[-0.125em] shrink-0 ${className}`} />;
}
