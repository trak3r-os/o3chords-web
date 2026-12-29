// WASI reactor calls and timer callbacks run serially on the same JS thread.
// libc++'s threadless target provides lock_guard but omits the mutex types.
#include <mutex>
namespace std {
struct mutex {
  void lock() {}
  void unlock() {}
};
using recursive_mutex = mutex;
}
