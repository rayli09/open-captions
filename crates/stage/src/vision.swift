// Apple Vision behind C functions: the person matte, and what is in a picture.

import CoreVideo
import Foundation
import Vision

func picture(_ bgra: UnsafeMutableRawPointer, _ width: Int, _ height: Int) -> CVPixelBuffer? {
    var image: CVPixelBuffer?
    CVPixelBufferCreateWithBytes(
        nil, width, height, kCVPixelFormatType_32BGRA, bgra, width * 4, nil, nil, nil, &image)
    return image
}

// One session per clip: Vision smooths the person matte across consecutive frames.
// That matte has soft hair, but holes in dark cloth. The mask of whole things in
// front has no holes, but hard edges, so both are given: first one, then the other.
final class PersonMatte {
    let people = VNGeneratePersonSegmentationRequest()
    let handler = VNSequenceRequestHandler()
    var pixels: [UInt8] = []

    init() {
        people.qualityLevel = .accurate
        people.outputPixelFormat = kCVPixelFormatType_OneComponent8
    }

    func run(_ bgra: UnsafeMutableRawPointer, _ width: Int, _ height: Int) -> (Int, Int)? {
        guard let image = picture(bgra, width, height), (try? handler.perform([people], on: image)) != nil,
            let mask = people.results?.first?.pixelBuffer
        else { return nil }
        let (w, h) = (CVPixelBufferGetWidth(mask), CVPixelBufferGetHeight(mask))
        pixels = [UInt8](repeating: 0, count: w * h * 2)
        read(mask, UInt8.self) { row, y in
            for x in 0..<w { pixels[y * w + x] = row[x] }
        }

        let things = VNGenerateForegroundInstanceMaskRequest()
        let still = VNImageRequestHandler(cvPixelBuffer: image)
        guard (try? still.perform([things])) != nil, let found = things.results?.first else { return (w, h) }
        // Only things that are mostly a person: not the plant beside them.
        var size = [Int](repeating: 0, count: 256)
        var person = size
        let labels = found.instanceMask
        let (lw, lh) = (CVPixelBufferGetWidth(labels), CVPixelBufferGetHeight(labels))
        read(labels, UInt8.self) { row, y in
            for x in 0..<lw {
                size[Int(row[x])] += 1
                person[Int(row[x])] += pixels[y * h / lh * w + x * w / lw] > 127 ? 1 : 0
            }
        }
        let who = found.allInstances.filteredIndexSet { person[$0] * 2 > size[$0] }
        guard !who.isEmpty, let front = try? found.generateScaledMaskForImage(forInstances: who, from: still)
        else { return (w, h) }
        let (fw, fh) = (CVPixelBufferGetWidth(front), CVPixelBufferGetHeight(front))
        read(front, Float.self) { row, y in
            // Every row of the matte that reads from this one.
            for to in (y * h + fh - 1) / fh..<min(((y + 1) * h + fh - 1) / fh, h) {
                for x in 0..<w { pixels[(h + to) * w + x] = UInt8(min(max(row[x * fw / w], 0), 1) * 255) }
            }
        }
        return (w, h)
    }
}

/// Hands out each row of a one-channel picture.
func read<T>(_ mask: CVPixelBuffer, _: T.Type, _ each: (UnsafePointer<T>, Int) -> Void) {
    CVPixelBufferLockBaseAddress(mask, .readOnly)
    defer { CVPixelBufferUnlockBaseAddress(mask, .readOnly) }
    guard let base = CVPixelBufferGetBaseAddress(mask) else { return }
    for y in 0..<CVPixelBufferGetHeight(mask) {
        let row = base + y * CVPixelBufferGetBytesPerRow(mask)
        each(UnsafePointer(row.assumingMemoryBound(to: T.self)), y)
    }
}

/// Which person each part of a picture belongs to: 0 is nobody. The numbers
/// may change from frame to frame. The caller frees the bytes.
@_cdecl("oc_who")
public func ocWho(
    _ bgra: UnsafeMutableRawPointer, _ width: Int, _ height: Int,
    _ outWidth: UnsafeMutablePointer<Int>, _ outHeight: UnsafeMutablePointer<Int>
) -> UnsafeMutableRawPointer? {
    autoreleasepool {
        let request = VNGeneratePersonInstanceMaskRequest()
        guard let image = picture(bgra, width, height),
            (try? VNImageRequestHandler(cvPixelBuffer: image).perform([request])) != nil
        else { return nil }
        guard let mask = request.results?.first?.instanceMask else {
            (outWidth.pointee, outHeight.pointee) = (1, 1)
            return calloc(1, 1)
        }
        CVPixelBufferLockBaseAddress(mask, .readOnly)
        defer { CVPixelBufferUnlockBaseAddress(mask, .readOnly) }
        let w = CVPixelBufferGetWidth(mask)
        let h = CVPixelBufferGetHeight(mask)
        guard let base = CVPixelBufferGetBaseAddress(mask), let out = malloc(w * h) else { return nil }
        for y in 0..<h {
            memcpy(out + y * w, base + y * CVPixelBufferGetBytesPerRow(mask), w)
        }
        (outWidth.pointee, outHeight.pointee) = (w, h)
        return out
    }
}

@_cdecl("oc_person_matte_new")
public func ocPersonMatteNew() -> UnsafeMutableRawPointer {
    Unmanaged.passRetained(PersonMatte()).toOpaque()
}

/// Returns the bytes of the person matte, then of the things in front, of one size.
/// They belong to the session until the next call. Null when Vision fails.
@_cdecl("oc_person_matte_run")
public func ocPersonMatteRun(
    _ session: UnsafeMutableRawPointer, _ bgra: UnsafeMutableRawPointer, _ width: Int,
    _ height: Int, _ outWidth: UnsafeMutablePointer<Int>, _ outHeight: UnsafeMutablePointer<Int>
) -> UnsafePointer<UInt8>? {
    let matte = Unmanaged<PersonMatte>.fromOpaque(session).takeUnretainedValue()
    return autoreleasepool {
        guard let (w, h) = matte.run(bgra, width, height) else { return nil }
        outWidth.pointee = w
        outHeight.pointee = h
        return matte.pixels.withUnsafeBufferPointer { $0.baseAddress }
    }
}

@_cdecl("oc_person_matte_free")
public func ocPersonMatteFree(_ session: UnsafeMutableRawPointer) {
    Unmanaged<PersonMatte>.fromOpaque(session).release()
}

/// Writes up to `most` hands: 21 joints each, as x, y in pixels from the top left and
/// how sure it is. Returns how many, or -1 when Vision fails.
@_cdecl("oc_hands")
public func ocHands(
    _ bgra: UnsafeMutableRawPointer, _ width: Int, _ height: Int,
    _ joints: UnsafeMutablePointer<Float>, _ most: Int
) -> Int {
    autoreleasepool {
        let order: [VNHumanHandPoseObservation.JointName] = [
            .wrist, .thumbCMC, .thumbMP, .thumbIP, .thumbTip,
            .indexMCP, .indexPIP, .indexDIP, .indexTip,
            .middleMCP, .middlePIP, .middleDIP, .middleTip,
            .ringMCP, .ringPIP, .ringDIP, .ringTip,
            .littleMCP, .littlePIP, .littleDIP, .littleTip,
        ]
        let request = VNDetectHumanHandPoseRequest()
        request.maximumHandCount = most
        guard let image = picture(bgra, width, height),
            (try? VNImageRequestHandler(cvPixelBuffer: image).perform([request])) != nil
        else { return -1 }
        let hands = (request.results ?? []).prefix(most)
        for (n, hand) in hands.enumerated() {
            for (i, name) in order.enumerated() {
                guard let point = try? hand.recognizedPoint(name) else { continue }
                let at = joints + (n * order.count + i) * 3
                at[0] = Float(point.location.x) * Float(width)
                at[1] = Float(1 - point.location.y) * Float(height)
                at[2] = point.confidence
            }
        }
        return hands.count
    }
}

/// Faces, and written text if `reading`, as JSON, boxes in 0...1 from the top left. The caller
/// frees the string. Null when Vision fails.
@_cdecl("oc_find")
public func ocFind(
    _ bgra: UnsafeMutableRawPointer, _ width: Int, _ height: Int, _ reading: Bool
) -> UnsafeMutablePointer<CChar>? {
    autoreleasepool {
        let faces = VNDetectFaceRectanglesRequest()
        let text = VNRecognizeTextRequest()
        text.recognitionLevel = .accurate
        guard let image = picture(bgra, width, height),
            (try? VNImageRequestHandler(cvPixelBuffer: image).perform(reading ? [faces, text] : [faces])) != nil
        else { return nil }
        func box(_ b: CGRect) -> [Double] { [b.minX, 1 - b.maxY, b.width, b.height] }
        let found: [String: Any] = [
            "faces": (faces.results ?? []).map { box($0.boundingBox) },
            "text": (text.results ?? []).compactMap { line -> [String: Any]? in
                guard let best = line.topCandidates(1).first, best.confidence >= 0.5
                else { return nil }
                return ["text": best.string, "box": box(line.boundingBox)]
            },
        ]
        guard let json = try? JSONSerialization.data(withJSONObject: found) else { return nil }
        return strdup(String(decoding: json, as: UTF8.self))
    }
}
