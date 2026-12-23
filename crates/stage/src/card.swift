import Foundation
import IOKit

/// How many times this Mac's graphics card has been reset since the Mac started.
@_cdecl("oc_card_resets")
public func ocCardResets() -> Int64 {
    var all: io_iterator_t = 0
    guard IOServiceGetMatchingServices(kIOMainPortDefault, IOServiceMatching("IOAccelerator"), &all) == KERN_SUCCESS
    else { return 0 }
    defer { IOObjectRelease(all) }
    var resets: Int64 = 0
    while case let card = IOIteratorNext(all), card != 0 {
        defer { IOObjectRelease(card) }
        let told = IORegistryEntryCreateCFProperty(card, "PerformanceStatistics" as CFString, kCFAllocatorDefault, 0)
        let facts = told?.takeRetainedValue() as? [String: Any]
        resets += (facts?["recoveryCount"] as? NSNumber)?.int64Value ?? 0
    }
    return resets
}
