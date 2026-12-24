// How fast this Mac's video chip writes H.264 at 1080p when frames are already on the GPU's side.
// encode SECONDS-CLIP SESSIONS : decodes the clip into memory first, then only the writing is timed.
import AVFoundation
import VideoToolbox
let url = URL(fileURLWithPath: CommandLine.arguments[1]), sessions = Int(CommandLine.arguments[2])!
let asset = AVURLAsset(url: url), track = asset.tracks(withMediaType: .video)[0]
let reader = try AVAssetReader(asset: asset)
let out = AVAssetReaderTrackOutput(track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange, kCVPixelBufferIOSurfacePropertiesKey as String: [:] as [String: Any]])
out.alwaysCopiesSampleData = false; reader.add(out); reader.startReading()
var frames: [CVPixelBuffer] = []
while let s = out.copyNextSampleBuffer(), frames.count < 300 { if let b = CMSampleBufferGetImageBuffer(s) { frames.append(b) } }
let total = 1476, start = Date(), group = DispatchGroup()
var bytes = 0; let lock = NSLock()
for k in 0..<sessions {
  group.enter()
  Thread.detachNewThread {
    var made: VTCompressionSession?
    VTCompressionSessionCreate(allocator: nil, width: 1920, height: 1080, codecType: kCMVideoCodecType_H264, encoderSpecification: nil, imageBufferAttributes: nil, compressedDataAllocator: nil, outputCallback: nil, refcon: nil, compressionSessionOut: &made)
    let s = made!
    VTSessionSetProperty(s, key: kVTCompressionPropertyKey_Quality, value: 0.7 as CFNumber)
    VTSessionSetProperty(s, key: kVTCompressionPropertyKey_RealTime, value: kCFBooleanFalse)
    VTSessionSetProperty(s, key: kVTCompressionPropertyKey_ProfileLevel, value: kVTProfileLevel_H264_High_AutoLevel)
    for i in 0..<(total / sessions) {
      VTCompressionSessionEncodeFrame(s, imageBuffer: frames[(k * 37 + i) % frames.count], presentationTimeStamp: CMTime(value: Int64(i), timescale: 60), duration: .invalid, frameProperties: nil, infoFlagsOut: nil) { _, _, sample in
        if let sample { lock.lock(); bytes += CMSampleBufferGetTotalSampleSize(sample); lock.unlock() }
      }
    }
    VTCompressionSessionCompleteFrames(s, untilPresentationTimeStamp: .invalid); group.leave()
  }
}
group.wait()
let t = Date().timeIntervalSince(start)
print("\(sessions) at once: \(total) frames in \(String(format: "%.2f", t)) s, \(Int(Double(total) / t)) a second, \(bytes / 1_000_000) MB")
