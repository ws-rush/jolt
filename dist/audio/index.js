import { Application, File, knownFolders, path } from '@nativescript/core';
import { createAudioCue } from '../core/audio.js';
let ambientLeases = 0, restoreSession;
function ambientSession() {
    const session = AVAudioSession.sharedInstance();
    if (!ambientLeases) {
        const category = session.category, mode = session.mode, options = session.categoryOptions;
        if (category !== AVAudioSessionCategoryAmbient &&
            category !== AVAudioSessionCategorySoloAmbient)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'The app owns a non-ambient audio session. Pass iosSession: application and configure its policy explicitly.' : joltErrorCode("JTO7PYB"));
        session.setCategoryError(AVAudioSessionCategoryAmbient);
        const appliedMode = session.mode, appliedOptions = session.categoryOptions;
        restoreSession = () => {
            if (session.category === AVAudioSessionCategoryAmbient &&
                session.mode === appliedMode &&
                session.categoryOptions === appliedOptions)
                session.setCategoryModeOptionsError(category, mode, options);
        };
    }
    ambientLeases++;
    let released = false;
    return () => {
        if (released)
            return;
        released = true;
        if (--ambientLeases === 0) {
            const restore = restoreSession;
            restoreSession = undefined;
            restore?.();
        }
    };
}
const audioCallbacks = new WeakMap();
let AudioDelegateClass;
function audioDelegate() {
    if (!AudioDelegateClass) {
        AudioDelegateClass = NSObject.extend({
            audioPlayerDidFinishPlayingSuccessfully(_player, success) {
                const callbacks = audioCallbacks.get(this);
                if (success)
                    callbacks?.complete?.();
                else
                    callbacks?.fail?.(new Error(process.env.NODE_ENV !== 'production' ? 'Native audio did not finish successfully.' : joltErrorCode("JTW02GY")));
            },
            audioPlayerDecodeErrorDidOccurError(_player, error) {
                audioCallbacks.get(this)?.fail?.(error);
            },
        }, { protocols: [AVAudioPlayerDelegate], name: 'JoltAudioCueDelegate' });
    }
    const delegate = AudioDelegateClass.new();
    const callbacks = {};
    audioCallbacks.set(delegate, callbacks);
    return { delegate, callbacks };
}
/** Preload a bundled/local one-shot. Native playback owns the clock; no JS frame polling. */
export function audioCue(file, options = {}) {
    if (typeof file !== 'string' || !file || /^(?:https?|content|data):/i.test(file))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Audio cues require a bundled or absolute local file path.' : joltErrorCode("JBI5C67"));
    if (options.iosSession !== undefined &&
        !['ambient', 'application'].includes(options.iosSession))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid iOS audio session policy.' : joltErrorCode("JQQKTOF"));
    const resolved = file.startsWith('~/')
        ? path.join(knownFolders.currentApp().path, file.slice(2))
        : file;
    if (!resolved.startsWith('/'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Audio files use ~/app-relative or absolute paths.' : joltErrorCode("JCFPOLA"));
    let disposePlatform = () => { }, off = () => { };
    let player, androidPlayer;
    let delegate;
    let ended = false, released = false;
    let fail;
    const adapter = {
        load(ready, rejected) {
            fail = rejected;
            if (!File.exists(resolved))
                throw new Error(process.env.NODE_ENV !== 'production' ? `Audio file is unavailable: ${file}` : joltErrorCode("JKMFXS3"));
            if (__IOS__) {
                if (options.iosSession !== 'application')
                    disposePlatform = ambientSession();
                player = AVAudioPlayer.alloc().initWithContentsOfURLError(NSURL.fileURLWithPath(resolved));
                if (!player || !player.prepareToPlay())
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Audio preparation failed.' : joltErrorCode("JALBMU5"));
                delegate = audioDelegate();
                delegate.callbacks.fail = (error) => fail?.(error);
                player.delegate = delegate.delegate;
                ready(player.duration * 1000);
            }
            else {
                androidPlayer = new android.media.MediaPlayer();
                androidPlayer.setAudioAttributes(new android.media.AudioAttributes.Builder()
                    .setUsage(android.media.AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
                    .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build());
                androidPlayer.setOnPreparedListener(new android.media.MediaPlayer.OnPreparedListener({
                    onPrepared: (p) => ready(p.getDuration()),
                }));
                androidPlayer.setOnErrorListener(new android.media.MediaPlayer.OnErrorListener({
                    onError: (_p, what, extra) => {
                        fail?.(new Error(process.env.NODE_ENV !== 'production' ? `Android audio error ${what}/${extra}` : joltErrorCode("JLW30G7")));
                        return true;
                    },
                }));
                androidPlayer.setDataSource(resolved);
                androidPlayer.prepareAsync();
            }
        },
        start(complete, rejected) {
            fail = rejected;
            if (__IOS__) {
                if (ended)
                    player.currentTime = 0;
                delegate.callbacks.complete = () => {
                    ended = true;
                    complete();
                };
                ended = false;
                if (!player.play())
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Native audio output could not start.' : joltErrorCode("JS2KXHT"));
            }
            else {
                if (ended)
                    androidPlayer.seekTo(0);
                ended = false;
                androidPlayer.setOnCompletionListener(new android.media.MediaPlayer.OnCompletionListener({
                    onCompletion: () => {
                        ended = true;
                        complete();
                    },
                }));
                androidPlayer.start();
            }
        },
        pause() {
            if (__IOS__)
                player?.pause();
            else
                androidPlayer?.pause();
        },
        stop() {
            ended = false;
            if (__IOS__) {
                player?.stop();
                if (player)
                    player.currentTime = 0;
                if (delegate)
                    delegate.callbacks.complete = undefined;
            }
            else if (androidPlayer) {
                androidPlayer.setOnCompletionListener(null);
                if (androidPlayer.isPlaying())
                    androidPlayer.pause();
                androidPlayer.seekTo(0);
            }
        },
        volume(value) {
            if (__IOS__) {
                if (player)
                    player.volume = value;
            }
            else
                androidPlayer?.setVolume(value, value);
        },
        dispose() {
            if (released)
                return;
            released = true;
            off();
            fail = undefined;
            if (__IOS__) {
                player?.stop();
                if (player)
                    player.delegate = null;
                delegate = undefined;
                player = undefined;
                disposePlatform();
            }
            else if (androidPlayer) {
                androidPlayer.setOnPreparedListener(null);
                androidPlayer.setOnCompletionListener(null);
                androidPlayer.setOnErrorListener(null);
                androidPlayer.release();
                androidPlayer = undefined;
            }
        },
    };
    const cue = createAudioCue(adapter, options);
    if (cue.status === 'failed')
        return cue;
    let held = false;
    const suspend = () => {
        if (!cue.suspended) {
            held = true;
            cue.suspend();
        }
    };
    const resume = () => {
        if (held) {
            held = false;
            cue.resume();
        }
    };
    Application.on(Application.suspendEvent, suspend);
    Application.on(Application.resumeEvent, resume);
    const observer = __IOS__
        ? Application.ios.addNotificationObserver(AVAudioSessionInterruptionNotification, () => cue.stop())
        : undefined;
    off = () => {
        Application.off(Application.suspendEvent, suspend);
        Application.off(Application.resumeEvent, resume);
        if (__IOS__ && observer)
            Application.ios.removeNotificationObserver(observer, AVAudioSessionInterruptionNotification);
    };
    return cue;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=index.js.map