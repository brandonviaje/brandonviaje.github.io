import { Link, useParams } from "react-router-dom";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import NavBar from "./NavBar";
import { getPost } from "../posts";

function Post() {
  const { slug } = useParams();
  const post = getPost(slug);

  return (
    <section className="flex justify-center px-6 sm:px-8 text-[#F6F8FF] min-h-screen">
      <div className="flex flex-col mt-16 mb-24 w-full max-w-xl items-start">
        <NavBar />

        <article className="mt-16 w-full">
          <Link
            to="/writings"
            className="text-sm text-gray-600 hover:text-white transition-colors"
          >
            ← writings
          </Link>

          {post ? (
            <>
              <h1 className="mt-6 text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                {post.title}
              </h1>
              <p className="mt-1 text-sm tabular-nums text-gray-600">{post.date}</p>
              <div className="post mt-10">
                <Markdown remarkPlugins={[remarkGfm]}>{post.body}</Markdown>
              </div>
            </>
          ) : (
            <p className="mt-6 text-gray-400">post not found.</p>
          )}
        </article>
      </div>
    </section>
  );
}

export default Post;
