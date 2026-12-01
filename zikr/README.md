# ذِكْر

تطبيق أندرويد بسيط لمتابعة الصلاة يوم بيوم:

- **الصلوات الخمس** وجنب كل صلاة ميعادها، ومعاها **السنن الرواتب** (سنة الفجر، قبلية وبعدية الظهر، بعدية المغرب والعشاء) و**النوافل** (الضحى، أربع قبل العصر، الوتر) و**قيام الليل**.
- **أذكار الصباح والمساء** كاملة بعدّاد لكل ذكر، ولما تخلّصها بتتعلّم لوحدها في يومك.
- كل يوم له صفحته بالتاريخ الميلادي والهجري، وتقدر ترجع لأي يوم فات وتعلّم عليه.
- **الإحصائيات الشهرية**: كام فرض/سنة/نافلة/ذكر عملت وكام فاتك، لكل بند لوحده، وتقويم ملوّن بأيام الشهر.
- **الأذان**: مع دخول وقت كل صلاة بيطلع إشعار بصوت الأذان (كامل أو مختصر أو صوت الإشعار العادي)، ومعاه تذكير اختياري قبل الأذان بدقايق، وتذكير بالأذكار وقيام الليل.
- المواعيد بتتحسب على الموبايل من غير نت (الهيئة المصرية العامة للمساحة افتراضياً)، ومعاها مدن مصر وبعض المدن العربية، وتعديل بالدقيقة لكل صلاة.
- كل البيانات على الموبايل نفسه، ومعاها نسخ واسترجاع احتياطي.

## التحميل

مع كل تعديل في فولدر `zikr/` بيتبني الـ APK تلقائياً على GitHub Actions، وبيتنشر في صفحة **Releases** باسم `zikr.apk` (إصدار «ذكر - أحدث نسخة أندرويد»).

## Build (English)

Plain HTML/CSS/JS in `www/`, wrapped with Capacitor 8 (`@capacitor/local-notifications` for prayer alerts).

```bash
cd zikr
npm install
npx cap add android
cp -r android-res/. android/app/src/main/res/
npx cap sync android
cd android && ./gradlew assembleDebug
```

Preview in a browser: `npm run serve` and open http://localhost:5174 (notifications only work in the APK).

## Credits

Adhan recording: [The Adhan - Muslim Call to Prayer - Aaqib Azeez](https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3) by Atcovi, Wikimedia Commons, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). `www/sounds/adhan.ogg` and `adhan_short.ogg` are trimmed, loudness-normalised mono re-encodes of it and are shared under the same license.
