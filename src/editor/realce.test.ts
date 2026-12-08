import { describe, expect, it } from 'vitest';
import { realcar } from './realce';

describe('realcar', () => {
  it('colore Python', () => {
    const html = realcar('def f(x):\n    return 1  # oi', 'python');
    expect(html).toContain('<span class="tok-keyword">def</span>');
    expect(html).toContain('tok-comment');
  });

  it('colore C# (palavras-chave, tipos, strings, números e comentários)', () => {
    const html = realcar('int n = 10; // contador\nvar l = new List<int>();\nConsole.WriteLine($"n = {n}");', 'csharp');
    expect(html).toContain('<span class="tok-typeName">int</span>');
    expect(html).toContain('<span class="tok-keyword">new</span>');
    expect(html).toContain('<span class="tok-typeName">List</span>');
    expect(html).toContain('<span class="tok-typeName">Console</span>');
    expect(html).toContain('<span class="tok-number">10</span>');
    expect(html).toContain('<span class="tok-comment">// contador</span>');
    expect(html).toContain('tok-string');
    // Quebras de linha preservadas.
    expect(html.split('\n')).toHaveLength(3);
  });

  it('aceita os apelidos cs e c#, e C', () => {
    expect(realcar('class A {}', 'cs')).toContain('tok-keyword');
    expect(realcar('class A {}', 'C#')).toContain('tok-keyword');
    expect(realcar('int main(void) { return 0; }', 'c')).toContain('tok-keyword');
  });

  it('string verbatim do C# não quebra o realce', () => {
    const html = realcar('var p = @"c:\\pasta\\""x";\nint a = 1;', 'csharp');
    expect(html).toContain('<span class="tok-typeName">int</span>');
  });

  it('escapa HTML e devolve texto puro em linguagem desconhecida', () => {
    expect(realcar('a < b && c', 'brainfuck')).toBe('a &lt; b &amp;&amp; c');
    expect(realcar('List<int>', 'csharp')).toContain('&lt;');
  });
});
