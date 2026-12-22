// Apple's speech engine behind a C function: what is said, and when.

import AVFoundation
import Foundation
import Speech

struct Said: Encodable {
    var text: String
    var start: Double
    var end: Double
    var sure: Double
}

struct Failure: Error {
    let why: String
}

@available(macOS 26, *)
func listen(_ path: String, _ language: String, _ download: Bool) async throws -> [Said] {
    guard SpeechTranscriber.isAvailable else { throw Failure(why: "this Mac cannot run Apple's speech engine") }
    guard let locale = await SpeechTranscriber.supportedLocale(equivalentTo: Locale(identifier: language)) else {
        let known = await SpeechTranscriber.supportedLocales.map { $0.identifier(.bcp47) }.sorted()
        throw Failure(why: "\(language) is not known. Known: \(known.joined(separator: " "))")
    }
    let ear = SpeechTranscriber(
        locale: locale, transcriptionOptions: [], reportingOptions: [],
        attributeOptions: [.audioTimeRange, .transcriptionConfidence])
    // Even a model that is on the Mac must be reserved before it counts as installed.
    try await AssetInventory.reserve(locale: locale)
    if await AssetInventory.status(forModules: [ear]) != .installed {
        guard download else {
            throw Failure(why: "the \(language) model is not on this Mac; --download gets it from Apple")
        }
        try await AssetInventory.assetInstallationRequest(supporting: [ear])?.downloadAndInstall()
    }
    let sound = try AVAudioFile(forReading: URL(fileURLWithPath: path))
    let analyzer = SpeechAnalyzer(modules: [ear])
    async let heard = words(ear)
    if let end = try await analyzer.analyzeSequence(from: sound) {
        try await analyzer.finalizeAndFinish(through: end)
    } else {
        await analyzer.cancelAndFinishNow()
    }
    return try await heard
}

@available(macOS 26, *)
func words(_ ear: SpeechTranscriber) async throws -> [Said] {
    var all: [Said] = []
    for try await result in ear.results {
        for run in result.text.runs {
            let text = String(result.text[run.range].characters).trimmingCharacters(in: .whitespacesAndNewlines)
            if text.isEmpty { continue }
            guard let time = run.audioTimeRange, text.contains(where: { $0.isLetter || $0.isNumber }) else {
                // A mark on its own belongs to the word before it.
                if !all.isEmpty { all[all.count - 1].text += text }
                continue
            }
            all.append(
                Said(
                    text: text, start: time.start.seconds, end: time.end.seconds,
                    sure: run.transcriptionConfidence ?? 1))
        }
    }
    return all
}

/// The words in a sound file as JSON, or {"error": why}. The caller frees it.
@_cdecl("oc_words")
public func oc_words(
    _ path: UnsafePointer<CChar>, _ language: UnsafePointer<CChar>, _ download: Bool
) -> UnsafeMutablePointer<CChar>? {
    let (path, language) = (String(cString: path), String(cString: language))
    final class Answer: @unchecked Sendable { var json = "" }
    let answer = Answer()
    let done = DispatchSemaphore(value: 0)
    Task.detached {
        defer { done.signal() }
        do {
            guard #available(macOS 26, *) else { throw Failure(why: "Apple's speech engine needs macOS 26") }
            let said = try await listen(path, language, download)
            answer.json = String(decoding: try JSONEncoder().encode(said), as: UTF8.self)
        } catch {
            let why = (error as? Failure)?.why ?? error.localizedDescription
            let json = try? JSONEncoder().encode(["error": why])
            answer.json = String(decoding: json ?? Data(), as: UTF8.self)
        }
    }
    done.wait()
    return strdup(answer.json)
}
