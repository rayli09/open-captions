// What src/mac.m and src/gl.m share.
#import <Foundation/Foundation.h>
#import <JavaScriptCore/JavaScriptCore.h>
#import <Metal/Metal.h>

int wrong(NSString *what);
extern id<MTLDevice> gpu;
extern JSContext *page;
// A canvas's texture by its number; made, or made anew, if a size is given that it does not have.
id<MTLTexture> canvas(uint32_t number, uint32_t w, uint32_t h);
id<MTLTexture> gl_canvas(uint32_t number, uint32_t w, uint32_t h);   // the same with its colours in GL's order
// Sends off what is drawn so far. Later work waits for `after` first, if it is not 0: a value of the event WebGL signals.
void mac_commit(void);
extern id<MTLSharedEvent> drawn;      // signalled with `sent` when the work sent off is done
extern uint64_t sent;
extern id<MTLSharedEvent> gl_drawn;   // the same for WebGL's work
extern uint64_t gl_sent, gl_awaited;
void gl_page(JSValue *native);
id<MTLCommandBuffer> mac_work(void);   // the next piece of our own work in the queue, to be sent off with mac_sent
void mac_sent(id<MTLCommandBuffer> work);
int footage_open(NSString *path, double at, double fps, int height, NSString **why);
uint32_t footage_frame(int frame);
void footage_turn(void);   // the page is about to draw again: pictures of frames may be let go
void mac_read(uint32_t number, int x, int y, int w, int h, uint8_t *out, int plain);
void mac_write(uint32_t number, int x, int y, int w, int h, const uint8_t *from, int row, int plain);
