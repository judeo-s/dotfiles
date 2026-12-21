pragma ComponentBehavior: Bound

import QtQuick
import Caelestia.Config
import Caelestia.I18n
import qs.components
import qs.components.filedialog
import qs.components.images
import qs.services
import qs.utils

Item {
    id: root

    property string source: Wallpapers.current
    property Item current
    property Item previous
    property bool completed

    onSourceChanged: {
        // Keep one ready image behind the incoming one. Discard unfinished
        // loads immediately instead of stacking full-screen GPU textures.
        if (current?.status === Image.Ready) {
            current.finishTransition();
            if (previous && previous !== current)
                previous.destroy();
            previous = current;
        } else if (current && current !== previous) {
            current.destroy();
        }

        if (!source) {
            if (previous)
                previous.destroy();
            previous = null;
            current = null;
        } else {
            current = imgComp.createObject(this, {
                path: source,
                transitionStyle: completed ? Math.floor(Math.random() * 16) : -1
            });
        }
    }

    Component.onCompleted: {
        if (source && !current)
            Qt.callLater(() => {
                if (current || !source) {
                    completed = true;
                    return;
                }
                current = imgComp.createObject(this, {
                    path: source,
                    transitionStyle: -1
                });
                completed = true;
            });
        else
            completed = true;
    }

    Loader {
        asynchronous: true
        anchors.fill: parent

        active: root.completed && !root.source

        sourceComponent: StyledRect {
            color: Colours.palette.m3surfaceContainer

            Row {
                anchors.centerIn: parent
                spacing: Tokens.spacing.largeIncreased

                MaterialIcon {
                    text: "sentiment_stressed"
                    color: Colours.palette.m3onSurfaceVariant
                    fontStyle: Tokens.font.icon.builders.extraLarge.scale(5).build()
                }

                Column {
                    anchors.verticalCenter: parent.verticalCenter
                    spacing: Tokens.spacing.small

                    StyledText {
                        text: Tr.tr("Wallpaper missing?")
                        color: Colours.palette.m3onSurfaceVariant
                        font: Tokens.font.body.builders.large.size(28 * 2).weight(Font.Bold).build()
                    }

                    StyledRect {
                        implicitWidth: selectWallText.implicitWidth + Tokens.padding.extraLargeIncreased
                        implicitHeight: selectWallText.implicitHeight + Tokens.padding.small

                        radius: Tokens.rounding.full
                        color: Colours.palette.m3primary

                        FileDialog {
                            id: dialog

                            title: Tr.tr("Select a wallpaper")
                            filterLabel: Tr.tr("Image files")
                            filters: Images.validImageExtensions
                            onAccepted: path => Wallpapers.setWallpaper(path)
                        }

                        StateLayer {
                            radius: parent.radius
                            color: Colours.palette.m3onPrimary
                            onClicked: dialog.open()
                        }

                        StyledText {
                            id: selectWallText

                            anchors.centerIn: parent

                            text: Tr.tr("Set it now!")
                            color: Colours.palette.m3onPrimary
                            font: Tokens.font.body.large
                        }
                    }
                }
            }
        }
    }

    Component {
        id: imgComp

        Item {
            id: frame

            anchors.fill: parent

            property alias path: img.path
            property int transitionStyle: -1
            readonly property int status: img.status
            readonly property int transitionDuration: transitionStyle < 0 ? Tokens.anim.durations.expressiveSlowEffects : 2100
            property real progress: 0
            property bool transitioning: false
            property bool started: false
            readonly property real seed: Math.random() * 1000

            function startTransition(): void {
                if (root.current !== frame || status !== Image.Ready || started)
                    return;
                started = true;
                if (transitionStyle < 0)
                    startupFade.start();
                else {
                    transitioning = true;
                    anim.start();
                    console.info("Wallpaper reveal started:", path, "style", transitionStyle);
                }
            }

            function finishTransition(): void {
                started = true;
                if (startupFade.running)
                    startupFade.stop();
                img.opacity = 1;
                if (anim.running)
                    anim.stop();
                progress = 1;
                transitioning = false;
            }

            CachingImage {
                id: img

                anchors.fill: parent
                opacity: frame.transitionStyle < 0 ? 0 : 1

                onStatusChanged: {
                    if (status === Image.Ready)
                        Qt.callLater(frame.startTransition);
                }
            }

            Anim {
                id: startupFade

                target: img
                property: "opacity"
                type: Anim.SlowEffects
                running: false
                from: 0
                to: 1
            }

            ShaderEffect {
                id: reveal

                anchors.fill: parent
                visible: frame.transitioning
                blending: true
                fragmentShader: Qt.resolvedUrl("wallpaper-reveal.frag.qsb")

                property var source: ShaderEffectSource {
                    sourceItem: img
                    hideSource: frame.transitioning || (frame.transitionStyle >= 0 && root.current === frame && !frame.started)
                    live: true
                }
                property real progress: frame.progress
                property real style: frame.transitionStyle
                property real seed: frame.seed
                property vector2d viewportSize: Qt.vector2d(width, height)
                property color accentColor: Colours.palette.m3primary
            }

            Anim {
                id: anim

                target: frame
                property: "progress"
                type: Anim.SlowSpatial
                duration: frame.transitionDuration
                running: false
                from: 0
                to: 1
                onStopped: {
                    frame.transitioning = false;
                    if (root.current === frame && root.previous && root.previous !== frame) {
                        root.previous.destroy();
                        root.previous = null;
                    }
                }
            }
        }
    }
}
