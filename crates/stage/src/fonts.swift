import CoreText
import Foundation

/// Lets every program of this login use the fonts in a folder, until it ends.
@_cdecl("oc_fonts")
public func ocFonts(_ path: UnsafePointer<CChar>) {
    let known = CTFontManagerCopyAvailableFontURLs() as? [URL] ?? []
    let have = Set(known.map { $0.standardizedFileURL.path })
    let folder = URL(fileURLWithPath: String(cString: path))
    let files = (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? []
    let new = files.filter {
        ["ttf", "otf", "ttc"].contains($0.pathExtension.lowercased()) && !have.contains($0.standardizedFileURL.path)
    }
    if new.isEmpty { return }
    let done = DispatchSemaphore(value: 0)
    CTFontManagerRegisterFontURLs(new as CFArray, .session, true) { _, finished in
        if finished { done.signal() }
        return true
    }
    _ = done.wait(timeout: .now() + 30)
}
